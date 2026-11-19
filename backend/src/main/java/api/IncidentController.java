package api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;

import model.Category;
import model.Employee;
import model.Impact;
import model.Incident;
import model.IncidentRequest;
import model.Service;
import model.Urgency;
import model.User;
import repository.IncidentRow;

import exception.InvalidInputException;

@RestController
public class IncidentController {

    private final Backend backend = new Backend();

    @GetMapping("/incidents")
    public List<IncidentRow> all(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String serviceId,
            @RequestParam(required = false) String technicianId) {
        return backend.incidents.search(status, priority, categoryId, serviceId, technicianId);
    }

    @GetMapping("/incidents/{id}")
    public IncidentRow byId(@PathVariable String id) {
        return backend.incidents.findById(id);
    }

    @PostMapping("/incidents/{id}/{action}")
    public IncidentRow transition(@PathVariable String id, @PathVariable String action) {
        Incident inc = backend.live.get(id);
        if (inc == null)
            inc = backend.rehydrate(id);
        if (inc == null)
            throw new InvalidInputException("Incident not loaded in this session: " + id);
        switch (action) {
            case "classify" -> backend.incidentService.classify(inc, "admin-1");
            case "assign" -> backend.incidentService.assign(inc, "admin-1");
            case "acknowledge" -> backend.incidentService.acknowledge(inc, "tech-1");
            case "start" -> backend.incidentService.startWork(inc, "tech-1");
            case "resolve" -> backend.incidentService.resolve(inc, "tech-1");
            case "verify" -> backend.incidentService.verify(inc, "emp-1");
            case "close" -> backend.incidentService.close(inc, "admin-1");
            default -> throw new InvalidInputException("Unknown action: " + action);
        }
        return backend.incidents.findById(id);
    }

    @PostMapping("/incidents")
    public IncidentRow create(@RequestBody CreateIncidentRequest body,
                              java.security.Principal principal) {
        Service service = backend.services.findById(body.serviceId());
        Category category = backend.categories.findById(body.categoryId());
        IncidentRequest request = new IncidentRequest(
                body.description(), body.title(), service, category,
                Impact.valueOf(body.impact()), Urgency.valueOf(body.urgency()), body.affectedUsers());

        String username = principal.getName();
        User reporter = new Employee(username, username, username + "@iitsm.com");
        Incident created = backend.incidentService.report(request, reporter);
        backend.live.put(created.getId(), created);
        return backend.incidents.findById(created.getId());
    }
}