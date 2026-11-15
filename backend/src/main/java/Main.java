
import java.util.*;
import exception.*;
import model.*;
import strategy.*;
import factory.*;
import java.time.*;
import repository.*;
import service.DuplicateDetector;
import service.IncidentService;
import service.TechnicianRecommender;
import observer.*;

public class Main {
    public static void main(String[] args) {

        db.Database.createSchema();
        System.out.println("Schema ready");

        Map<Priority, SlaPolicy> policies = new EnumMap<>(Priority.class);
        policies.put(Priority.P1, new SlaPolicy(Priority.P1, 5, 30));
        policies.put(Priority.P2, new SlaPolicy(Priority.P2, 15, 120));
        policies.put(Priority.P3, new SlaPolicy(Priority.P3, 60, 480));
        policies.put(Priority.P4, new SlaPolicy(Priority.P4, 240, 1440));

        PriorityStrategy strategy = new RuleBasedPriorityStrategy();
        IncidentFactory factory = new IncidentFactory(policies, strategy);
        Employee reporter = new Employee("EMP-1", "Asha", "asha@corp.com");
        CategoryRepository categories = new CategoryRepository();
        categories.add(new Category("NET", "Network"));
        categories.add(new Category("HW", "Hardware"));
        categories.add(new Category("SW", "Software"));

        Service payment = new Service("SVC-1", "Payment Application",
                "Card and UPI payments", BusinessCriticality.CRITICAL);
        IncidentRequest paymentOutage = new IncidentRequest(
                "Payment app unavailable", payment, categories.findById("SW"), Impact.CRITICAL, Urgency.CRITICAL, 10);

        Incident inc = factory.create("INC10241", paymentOutage, reporter);
        inc.classify();
        inc.assign();
        System.out.println(inc.getId() + " is " + inc.getStatus());
        System.out.println("Resolve within " + policies.get(inc.getPriority()).getResolutionMinutes() + " min");
        System.out.println("Category: " + inc.getCategory());
        System.out.println("Reporter: " + inc.getReporter().getName());

        Incident inc1 = factory.create("INC1024", paymentOutage, reporter);
        Incident inc2 = factory.create("INC2024", paymentOutage, reporter);
        Incident inc3 = factory.create("INC3024", paymentOutage, reporter);
        Incident inc4 = factory.create("INC4024", paymentOutage, reporter);

        System.out.println("Case 1: resolve a NEW incident");
        try {
            inc1.resolve();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 2: walking through the incident using the new changes");
        try {

            inc2.classify();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.assign();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.acknowledge();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.startWork();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.resolve();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.verify();
            System.out.println("INC2: " + inc2.getStatus());
            inc2.close();
            System.out.println("INC2: " + inc2.getStatus());
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("Case 3: resolve a CLOSED incident");
        try {
            inc2.resolve();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
        System.out.println("Case 4: close() on a brand new incident");
        try {
            inc3.close();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
        System.out.println("Case 5: calling assign on a NEW incident");
        try {
            inc4.assign();
        } catch (InvalidTransitionException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Priority strategy ---");

        System.out.println("Priority Case 1: " + strategy.calculate(
                Impact.HIGH, Urgency.LOW, BusinessCriticality.CRITICAL, 5));
        System.out.println("Priority Case 2: " + strategy.calculate(
                Impact.LOW, Urgency.LOW, BusinessCriticality.LOW, 200));
        System.out.println("Priority Case 3: " + strategy.calculate(
                Impact.CRITICAL, Urgency.CRITICAL, BusinessCriticality.CRITICAL, 1));
        System.out.println("Priority Case 4: " + strategy.calculate(
                Impact.MEDIUM, Urgency.MEDIUM, BusinessCriticality.MEDIUM, 1));
        System.out.println("Priority Case 5: " + strategy.calculate(
                Impact.LOW, Urgency.LOW, BusinessCriticality.LOW, 1));
        System.out.println("--- Service ---");
        System.out.println("Service: " + payment.getName()
                + " (" + payment.getCriticality() + ")");
        System.out.println("Priority via service: " + strategy.calculate(
                Impact.HIGH, Urgency.LOW, payment.getCriticality(), 5));
        try {
            new Service("SVC-2", " ", "x", BusinessCriticality.LOW);
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        try {
            new SlaPolicy(Priority.P1, 30, 5);
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- SLA ---");
        IncidentRequest slaReq = new IncidentRequest("Slow fix", payment, categories.findById("NET"), Impact.HIGH,
                Urgency.HIGH, 10);
        Instant t0 = Instant.parse("2026-11-09T10:00:00Z");
        Incident late = new Incident("INC-SLA", slaReq, reporter, Priority.P1,
                t0, t0.plusSeconds(5 * 60), t0.plusSeconds(30 * 60));
        late.classify();
        late.assign();
        late.acknowledge(t0.plusSeconds(2 * 60));
        late.startWork();
        System.out.println(late.isResponseBreached(t0.plusSeconds(60 * 60)));
        System.out.println(late.isResolutionBreached(t0.plusSeconds(20 * 60)));
        System.out.println(late.isResolutionBreached(t0.plusSeconds(31 * 60)));
        late.resolve(t0.plusSeconds(40 * 60));
        System.out.println(late.isResolutionBreached(t0.plusSeconds(24 * 60 * 60)));

        try {
            new IncidentRequest(" ", payment, categories.findById("SW"), Impact.LOW, Urgency.LOW, -5);
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Users ---");
        Employee emp = new Employee("EMP-1", "Asha", "asha@corp.com");
        System.out.println(emp.getName() + " is " + emp.getRole());
        try {
            new Employee("EMP-2", " ", "x@corp.com");
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Categories ---");
        System.out.println("All: " + categories.getAll());

        categories.add(new Category("ACC", "Access Management")); // admin adds one at runtime
        System.out.println("After admin add: " + categories.getAll());

        System.out.println("Look up HW: " + categories.findById("HW"));

        try {
            categories.add(new Category("NET", "Networking"));
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }
        try {
            categories.findById("XYZ");
        } catch (InvalidInputException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Technician ---");
        Set<Category> skills = new HashSet<>();
        skills.add(categories.findById("NET"));
        skills.add(categories.findById("HW"));
        Technician tech = new Technician("TECH-1", "Ravi", "ravi@corp.com", skills, 3);
        System.out.println(tech.getName() + " is " + tech.getRole()
                + ", load " + tech.getActiveIncidents() + "/" + tech.getMaxConcurrent());
        System.out.println("Knows Network? " + tech.hasSkill(categories.findById("NET")));
        System.out.println("Knows Software? " + tech.hasSkill(categories.findById("SW")));
        tech.assignOne();
        tech.assignOne();
        System.out.println("After 2: load " + tech.getActiveIncidents() + ", hasCapacity? " + tech.hasCapacity());
        tech.assignOne();
        System.out.println("After 3: hasCapacity? " + tech.hasCapacity());

        System.out.println("--- Assignment ---");
        Technician t1 = new Technician("T1", "Ravi", "ravi@corp.com",
                Set.of(categories.findById("NET"), categories.findById("HW")), 3);
        Technician t2 = new Technician("T2", "Mira", "mira@corp.com",
                Set.of(categories.findById("NET")), 3);
        Technician t3 = new Technician("T3", "Sam", "sam@corp.com",
                Set.of(categories.findById("SW")), 3);
        t1.assignOne();
        t1.assignOne(); // Ravi now has load 2; Mira and Sam have 0
        List<Technician> team = List.of(t1, t2, t3);

        Incident netInc = factory.create("INC-NET", new IncidentRequest(
                "VPN down", payment, categories.findById("NET"), Impact.HIGH, Urgency.HIGH, 10), reporter);

        AssignmentStrategy skillBased = new SkillBasedAssignmentStrategy();
        AssignmentStrategy loadBased = new LoadBasedAssignmentStrategy();

        System.out.println("Skill-based picks: " + skillBased.assign(netInc, team).getName());
        System.out.println("Load-based picks:  " + loadBased.assign(netInc, team).getName());

        Incident hwInc = factory.create("INC-HW", new IncidentRequest(
                "Printer broken", payment, categories.findById("HW"), Impact.LOW, Urgency.LOW, 1), reporter);
        t1.assignOne(); // Ravi now load 3 = full; he's the only HW tech
        try {
            skillBased.assign(hwInc, team);
        } catch (NoAvailableTechnicianException e) {
            System.out.println("Blocked: " + e.getMessage());
        }

        System.out.println("--- Audit (Observer) ---");
        IncidentEventPublisher publisher = new IncidentEventPublisher();
        AuditObserver audit = new AuditObserver();
        publisher.subscribe(audit);

        publisher.publish(new IncidentEvent("INC-NET", "emp-asha", "CLASSIFY", "NEW", "CLASSIFIED"));
        publisher.publish(new IncidentEvent("INC-NET", "tech-ravi", "ASSIGN", "CLASSIFIED", "ASSIGNED"));

        for (AuditRecord r : audit.getLog()) {
            System.out.println(r);
        }
        System.out.println("Audit entries: " + audit.getLog().size());

        System.out.println("--- Notifications (Observer) ---");
        ConsoleNotificationChannel console = new ConsoleNotificationChannel();
        InAppNotificationChannel inApp = new InAppNotificationChannel();
        NotificationObserver notifier = new NotificationObserver(List.of(console, inApp));
        publisher.subscribe(notifier);

        publisher.publish(new IncidentEvent("INC-NET", "tech-ravi", "RESOLVE", "IN_PROGRESS", "RESOLVED"));

        System.out.println("In-app inbox size: " + inApp.getInbox().size());
        System.out.println("In-app[0]: " + inApp.getInbox().get(0));
        System.out.println("Audit entries now: " + audit.getLog().size());

        System.out.println("--- Workflow 1: report -> classify -> assign ---");
        IncidentEventPublisher bus = new IncidentEventPublisher();
        AuditObserver wfAudit = new AuditObserver();
        NotificationObserver wfNotifier = new NotificationObserver(List.of(new ConsoleNotificationChannel()));
        bus.subscribe(wfAudit);
        bus.subscribe(wfNotifier);

        List<Technician> wfTeam = List.of(
                new Technician("T1", "Ravi", "ravi@corp.com", Set.of(categories.findById("NET")), 3),
                new Technician("T2", "Mira", "mira@corp.com", Set.of(categories.findById("NET")), 3));

        IncidentService service = new IncidentService(factory, new LoadBasedAssignmentStrategy(), wfTeam, bus, new IncidentRepository());

        IncidentRequest wfReq = new IncidentRequest("VPN down for the team", payment,
                categories.findById("NET"), Impact.HIGH, Urgency.HIGH, 20);

        Incident wfInc = service.report(wfReq, reporter);
        System.out.println(
                "Reported " + wfInc.getId() + " at priority " + wfInc.getPriority() + ", status " + wfInc.getStatus());
        service.classify(wfInc, "admin-1");
        System.out.println("After classify: " + wfInc.getStatus());
        Technician handler = service.assign(wfInc, "admin-1");
        System.out.println("Assigned to " + handler.getName() + ", status " + wfInc.getStatus()
                + ", their load now " + handler.getActiveIncidents());
        System.out.println("Audit trail for this workflow:");
        for (AuditRecord r : wfAudit.getLog())
            System.out.println("  " + r);

        System.out.println("--- Workflow 2: acknowledge -> resolve -> close ---");
        service.acknowledge(wfInc, handler.getId());
        System.out.println("After acknowledge: " + wfInc.getStatus());
        service.startWork(wfInc, handler.getId());
        System.out.println("After startWork: " + wfInc.getStatus());
        System.out.println("Ravi load before resolve: " + handler.getActiveIncidents());
        service.resolve(wfInc, handler.getId());
        System.out.println("After resolve: " + wfInc.getStatus() + ", Ravi load now " + handler.getActiveIncidents());
        service.verify(wfInc, "emp-asha");
        System.out.println("After verify: " + wfInc.getStatus());
        service.close(wfInc, "admin-1");
        System.out.println("After close: " + wfInc.getStatus());
        System.out.println("Full audit trail (" + wfAudit.getLog().size() + " entries):");
        for (AuditRecord r : wfAudit.getLog())
            System.out.println("  " + r);

        System.out.println("--- Administrator ---");
        Administrator admin = new Administrator("ADM-1", "Riya", "riya@corp.com");
        System.out.println(admin.getName() + " is " + admin.getRole());

        System.out.println("--- Technician recommendation ---");
        List<Technician> pool = List.of(
                new Technician("T1", "Ravi", "ravi@corp.com",
                        Set.of(categories.findById("NET"), categories.findById("HW")), 3),
                new Technician("T2", "Mira", "mira@corp.com", Set.of(categories.findById("NET")), 3),
                new Technician("T3", "Sam", "sam@corp.com", Set.of(categories.findById("SW")), 3));
        pool.get(0).assignOne();
        pool.get(0).assignOne(); // Ravi load 2; Mira and Sam load 0
        Incident recInc = factory.create("INC-REC", new IncidentRequest(
                "Switch config issue", payment, categories.findById("NET"), Impact.HIGH, Urgency.HIGH, 5), reporter);
        TechnicianRecommender recommender = new TechnicianRecommender();
        List<Technician> ranked = recommender.recommend(recInc, pool);
        System.out.println("Recommended for a NET incident (best first):");
        for (Technician t : ranked) {
            System.out.println(
                    "  " + t.getName() + " (load " + t.getActiveIncidents() + "/" + t.getMaxConcurrent() + ")");
        }

        System.out.println("--- Duplicate detection ---");
        List<Incident> existing = new ArrayList<>();
        existing.add(factory.create("INC-D1", new IncidentRequest(
                "Payment gateway is down for all users", payment, categories.findById("SW"), Impact.CRITICAL,
                Urgency.CRITICAL, 100), reporter));
        existing.add(factory.create("INC-D2", new IncidentRequest(
                "Printer on 3rd floor not working", payment, categories.findById("HW"), Impact.LOW, Urgency.LOW, 2),
                reporter));

        DuplicateDetector detector = new DuplicateDetector(0.4);
        List<Incident> dupes = detector.findSimilar("Payment gateway down for all users", existing);
        System.out.println("Possible duplicates of 'Payment gateway down for all users':");
        for (Incident d : dupes) {
            System.out.println("  " + d.getId() + ": " + d.getDescription());
        }
        System.out.println("Count: " + dupes.size());

        System.out.println("--- Persistence: audit ---");
        AuditRepository auditRepo = new AuditRepository();
        auditRepo.save(new AuditRecord(Instant.now(), "INC-DB-TEST", "admin-1", "CLASSIFY", "NEW", "CLASSIFIED"));
        List<AuditRecord> stored = auditRepo.findByIncident("INC-DB-TEST");
        System.out.println("Audit rows in DB for INC-DB-TEST: " + stored.size());
        for (AuditRecord r : stored)
            System.out.println("  " + r);

        System.out.println("--- Persistence: incidents ---");
        IncidentRepository incidentRepo = new IncidentRepository();
        incidentRepo.save(wfInc);
        IncidentRow row = incidentRepo.findById(wfInc.getId());
        System.out.println("Loaded " + row.id() + " | status " + row.status()
                + " | priority " + row.priority() + " | service " + row.serviceId()
                + " | reporter " + row.reporterId());
        System.out.println("Total incidents in DB: " + incidentRepo.findAll().size());

        System.out.println("--- Persistence: live audit via Observer ---");
        IncidentEventPublisher dbBus = new IncidentEventPublisher();
        AuditRepository liveAudit = new AuditRepository();
        dbBus.subscribe(new DbAuditObserver(liveAudit));

        dbBus.publish(new IncidentEvent("INC-LIVE", "admin-1", "REPORT", "-", "NEW"));
        dbBus.publish(new IncidentEvent("INC-LIVE", "admin-1", "CLASSIFY", "NEW", "CLASSIFIED"));

        System.out.println("Audit rows persisted for INC-LIVE: " + liveAudit.findByIncident("INC-LIVE").size());
    }

}
