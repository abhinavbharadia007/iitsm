package api;

import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;

import org.springframework.security.core.Authentication;

import model.Category;
import model.Employee;

import model.Impact;
import model.Incident;
import model.IncidentRequest;
import model.Priority;
import model.Service;
import model.SlaPolicy;
import model.Technician;
import model.Urgency;
import model.User;
import repository.IncidentRow;
import service.DuplicateDetector;
import service.TechnicianRecommender;
import strategy.LoadBasedAssignmentStrategy;
import strategy.RuleBasedPriorityStrategy;
import strategy.SkillBasedAssignmentStrategy;

import exception.InvalidInputException;

@RestController
public class IncidentController {

    public record TechnicianRec(String id, String name, int activeIncidents) {}
    public record CheckDuplicatesRequest(String description) {}
    public record DuplicateRec(String id, String title, String status) {}

    private final Backend backend;
    private final TechnicianRecommender recommender = new TechnicianRecommender();
    private final DuplicateDetector detector = new DuplicateDetector(0.3);

    public IncidentController(Backend backend) {
        this.backend = backend;
    }

    @GetMapping("/incidents")
    public List<IncidentRow> all(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String serviceId,
            @RequestParam(required = false) String technicianId,
            Authentication auth) {
        String scopedTech = technicianId;
        if (isTechnician(auth)) {
            Technician me = technicianFor(auth.getName());
            if (me == null) return List.of();
            scopedTech = me.getId(); // technicians only ever see their own incidents
        }
        return backend.incidents.search(status, priority, categoryId, serviceId, scopedTech);
    }

    // ── Role scoping: technicians see/act only on incidents assigned to them ──

    private static boolean isTechnician(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_TECHNICIAN"));
    }

    // Login username maps to the technician whose name matches it (ravi -> T1 Ravi).
    private Technician technicianFor(String username) {
        for (Technician t : backend.team) {
            if (t.getName().equalsIgnoreCase(username)) return t;
        }
        return null;
    }

    // Throws "not found" (not "forbidden") so a technician can't probe other incidents.
    private void requireVisible(String id, Authentication auth) {
        if (!isTechnician(auth)) return;
        Technician me = technicianFor(auth.getName());
        IncidentRow row = backend.incidents.findById(id);
        if (me == null || row == null || !me.getId().equals(row.assignedTechnicianId()))
            throw new InvalidInputException("Incident not found: " + id);
    }

    @GetMapping("/incidents/{id}")
    public IncidentRow byId(@PathVariable String id, Authentication auth) {
        requireVisible(id, auth);
        return backend.incidents.findById(id);
    }

    @GetMapping("/incidents/{id}/recommendations")
    public List<TechnicianRec> recommendations(@PathVariable String id, Authentication auth) {
        requireVisible(id, auth);
        Incident inc = backend.live.get(id);
        if (inc == null)
            inc = backend.rehydrate(id);
        if (inc == null)
            throw new InvalidInputException("Incident not found: " + id);
        List<Technician> ranked = recommender.recommend(inc, backend.team);
        return ranked.stream()
                .map(t -> new TechnicianRec(t.getId(), t.getName(), t.getActiveIncidents()))
                .toList();
    }

    public record AuditEntry(String incidentId, String actor, String action,
                             String fromStatus, String toStatus, String timestamp) {}

    private final repository.AuditRepository audits = new repository.AuditRepository();

    @GetMapping("/incidents/{id}/audit")
    public List<AuditEntry> audit(@PathVariable String id) {
        if (backend.incidents.findById(id) == null)
            throw new InvalidInputException("Incident not found: " + id);
        return audits.findByIncident(id).stream()
                .map(r -> new AuditEntry(r.getIncidentId(), r.getActorId(), r.getAction(),
                        r.getFromStatus(), r.getToStatus(), r.getAt().toString()))
                .toList();
    }

    @PostMapping("/incidents/{id}/{action}")
    public IncidentRow transition(@PathVariable String id, @PathVariable String action,
                                  java.security.Principal principal, Authentication auth) {
        requireVisible(id, auth);
        Incident inc = backend.live.get(id);
        if (inc == null)
            inc = backend.rehydrate(id);
        if (inc == null)
            throw new InvalidInputException("Incident not loaded in this session: " + id);
        String actor = principal.getName();
        switch (action) {
            case "classify" -> backend.incidentService.classify(inc, actor);
            case "assign" -> backend.incidentService.assign(inc, actor);
            case "acknowledge" -> backend.incidentService.acknowledge(inc, actor);
            case "start" -> backend.incidentService.startWork(inc, actor);
            case "resolve" -> backend.incidentService.resolve(inc, actor);
            case "verify" -> backend.incidentService.verify(inc, actor);
            case "close" -> backend.incidentService.close(inc, actor);
            case "reopen" -> backend.incidentService.reopen(inc, actor);
            case "reassign" -> backend.incidentService.reassign(inc, actor);
            default -> throw new InvalidInputException("Unknown action: " + action);
        }
        return backend.incidents.findById(id);
    }

    @PostMapping("/incidents/{id}/reclassify")
    public IncidentRow reclassify(@PathVariable String id, @RequestParam String categoryId,
                                  java.security.Principal principal, Authentication auth) {
        requireVisible(id, auth);
        Incident inc = backend.live.get(id);
        if (inc == null) inc = backend.rehydrate(id);
        if (inc == null) throw new InvalidInputException("Incident not found: " + id);
        Category cat = backend.categories.findById(categoryId);
        backend.incidentService.reclassify(inc, cat, principal.getName());
        return backend.incidents.findById(id);
    }

    @PostMapping("/incidents")
    public IncidentRow create(@RequestBody CreateIncidentRequest body,
                              java.security.Principal principal) {
        requireText(body.title(), "title");
        requireText(body.description(), "description");
        requireText(body.serviceId(), "serviceId");
        requireText(body.categoryId(), "categoryId");
        if (body.affectedUsers() < 1)
            throw new InvalidInputException("affectedUsers must be at least 1");
        Impact impact = parseEnum(Impact.class, body.impact(), "impact");
        Urgency urgency = parseEnum(Urgency.class, body.urgency(), "urgency");

        Service service = backend.services.findById(body.serviceId());
        Category category = backend.categories.findById(body.categoryId());
        IncidentRequest request = new IncidentRequest(
                body.description(), body.title(), service, category,
                impact, urgency, body.affectedUsers());

        String username = principal.getName();
        User reporter = new Employee(username, username, username + "@iitsm.com");
        Incident created = backend.incidentService.report(request, reporter);
        backend.live.put(created.getId(), created);
        return backend.incidents.findById(created.getId());
    }

    private static void requireText(String value, String field) {
        if (value == null || value.isBlank())
            throw new InvalidInputException(field + " is required");
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String value, String field) {
        requireText(value, field);
        try {
            return Enum.valueOf(type, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new InvalidInputException("Invalid " + field + ": " + value
                    + ". Allowed values: " + java.util.Arrays.toString(type.getEnumConstants()));
        }
    }

    @GetMapping("/notifications")
    public List<String> notifications() {
        List<String> inbox = backend.inAppNotifications.getInbox();
        List<String> reversed = new ArrayList<>(inbox);
        java.util.Collections.reverse(reversed);
        return reversed;
    }

    @GetMapping("/admin/assignment-strategy")
    public java.util.Map<String, String> getStrategy() {
        String type = backend.incidentService.getAssignmentStrategy() instanceof SkillBasedAssignmentStrategy
                ? "SKILL" : "LOAD";
        return java.util.Map.of("type", type);
    }

    @PostMapping("/admin/assignment-strategy")
    public java.util.Map<String, String> setStrategy(@RequestParam String type) {
        switch (type.toUpperCase()) {
            case "SKILL" -> backend.incidentService.setAssignmentStrategy(new SkillBasedAssignmentStrategy());
            case "LOAD" -> backend.incidentService.setAssignmentStrategy(new LoadBasedAssignmentStrategy());
            default -> throw new InvalidInputException("Unknown strategy type: " + type + ". Use SKILL or LOAD.");
        }
        return java.util.Map.of("type", type.toUpperCase());
    }

    @PostMapping("/incidents/check-duplicates")
    public List<DuplicateRec> checkDuplicates(@RequestBody CheckDuplicatesRequest body) {
        if (body.description() == null || body.description().isBlank())
            throw new InvalidInputException("Description is required");

        List<IncidentRow> rows = backend.incidents.findAll();
        List<Incident> all = new ArrayList<>();
        for (IncidentRow row : rows) {
            Incident inc = backend.live.get(row.id());
            if (inc == null)
                inc = backend.rehydrateFromRow(row);
            all.add(inc);
        }

        List<Incident> matches = detector.findSimilar(body.description(), all);
        return matches.stream()
                .map(m -> new DuplicateRec(m.getId(), m.getTitle(), m.getStatus()))
                .toList();
    }

    // ── Admin-configurable SLA policies ──

    public record SlaConfigEntry(String priority, int responseMinutes, int resolutionMinutes) {}
    public record UpdateSlaRequest(String priority, int responseMinutes, int resolutionMinutes) {}

    @GetMapping("/admin/sla")
    public List<SlaConfigEntry> getSlaConfig() {
        java.util.Map<Priority, SlaPolicy> policies = backend.incidentService.getFactory().getPolicies();
        return policies.values().stream()
                .map(p -> new SlaConfigEntry(p.getPriority().name(), p.getResponseMinutes(), p.getResolutionMinutes()))
                .sorted(java.util.Comparator.comparing(SlaConfigEntry::priority))
                .toList();
    }

    @PostMapping("/admin/sla")
    public SlaConfigEntry updateSla(@RequestBody UpdateSlaRequest body) {
        Priority p;
        try { p = Priority.valueOf(body.priority()); }
        catch (IllegalArgumentException e) { throw new InvalidInputException("Invalid priority: " + body.priority()); }
        if (body.responseMinutes() <= 0 || body.resolutionMinutes() <= 0)
            throw new InvalidInputException("SLA targets must be positive");
        if (body.resolutionMinutes() < body.responseMinutes())
            throw new InvalidInputException("Resolution target cannot be shorter than response target");
        SlaPolicy updated = new SlaPolicy(p, body.responseMinutes(), body.resolutionMinutes());
        backend.incidentService.getFactory().getPolicies().put(p, updated);
        return new SlaConfigEntry(p.name(), body.responseMinutes(), body.resolutionMinutes());
    }

    // ── Admin-configurable priority thresholds ──

    public record ThresholdsResponse(int p1Threshold, int p2Threshold, int p3Threshold, int userBumpLimit) {}
    public record UpdateThresholdsRequest(int p1Threshold, int p2Threshold, int p3Threshold, int userBumpLimit) {}

    @GetMapping("/admin/priority-thresholds")
    public ThresholdsResponse getThresholds() {
        RuleBasedPriorityStrategy s = (RuleBasedPriorityStrategy) backend.incidentService.getFactory().getPriorityStrategy();
        return new ThresholdsResponse(s.getP1Threshold(), s.getP2Threshold(), s.getP3Threshold(), s.getUserBumpLimit());
    }

    @PostMapping("/admin/priority-thresholds")
    public ThresholdsResponse updateThresholds(@RequestBody UpdateThresholdsRequest body) {
        if (body.p1Threshold() <= body.p2Threshold() || body.p2Threshold() <= body.p3Threshold() || body.p3Threshold() <= 0)
            throw new InvalidInputException("Thresholds must be positive and ordered: P1 > P2 > P3 > 0");
        if (body.userBumpLimit() <= 0)
            throw new InvalidInputException("User bump limit must be positive");
        RuleBasedPriorityStrategy s = (RuleBasedPriorityStrategy) backend.incidentService.getFactory().getPriorityStrategy();
        s.setP1Threshold(body.p1Threshold());
        s.setP2Threshold(body.p2Threshold());
        s.setP3Threshold(body.p3Threshold());
        s.setUserBumpLimit(body.userBumpLimit());
        return new ThresholdsResponse(s.getP1Threshold(), s.getP2Threshold(), s.getP3Threshold(), s.getUserBumpLimit());
    }
}