package api;

import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.HashMap;

import factory.IncidentFactory;
import model.BusinessCriticality;
import model.Category;
import model.Employee;
import model.Impact;
import model.Incident;
import model.Priority;
import model.Service;
import model.SlaPolicy;
import model.Technician;
import model.Urgency;
import model.User;
import observer.InAppNotificationChannel;
import observer.IncidentEventPublisher;
import repository.AuditRepository;
import repository.CategoryRepository;
import repository.DbAuditObserver;
import repository.IncidentRepository;
import repository.IncidentRow;
import repository.ServiceRepository;
import service.IncidentService;
import state.IncidentState;
import strategy.LoadBasedAssignmentStrategy;
import strategy.RuleBasedPriorityStrategy;

@org.springframework.stereotype.Component
public class Backend {
    public final CategoryRepository categories = new CategoryRepository();
    public final ServiceRepository services = new ServiceRepository();
    public final IncidentRepository incidents = new IncidentRepository();
    public final IncidentService incidentService;
    public final Map<String, Incident> live = new HashMap<>();
    public final List<Technician> team;
    public final InAppNotificationChannel inAppNotifications = new InAppNotificationChannel();

    public Backend() {
        categories.add(new Category("NET", "Network"));
        categories.add(new Category("HW", "Hardware"));
        categories.add(new Category("SW", "Software"));
        categories.add(new Category("ACC", "Access Management"));

        services.add(new Service("SVC-1", "Payment Application", "", BusinessCriticality.CRITICAL));
        services.add(new Service("SVC-2", "Authentication / SSO", "", BusinessCriticality.CRITICAL));
        services.add(new Service("SVC-3", "Customer Database", "", BusinessCriticality.CRITICAL));
        services.add(new Service("SVC-4", "Email Service", "", BusinessCriticality.HIGH));
        services.add(new Service("SVC-5", "Network / VPN", "", BusinessCriticality.HIGH));
        services.add(new Service("SVC-6", "CRM", "", BusinessCriticality.HIGH));
        services.add(new Service("SVC-7", "HR Portal", "", BusinessCriticality.MEDIUM));
        services.add(new Service("SVC-8", "File Storage / Drive", "", BusinessCriticality.MEDIUM));
        services.add(new Service("SVC-9", "Video Conferencing", "", BusinessCriticality.MEDIUM));
        services.add(new Service("SVC-10", "Internal Wiki", "", BusinessCriticality.LOW));
        services.add(new Service("SVC-11", "Printing Service", "", BusinessCriticality.LOW));
        services.add(new Service("SVC-12", "Workstation / Laptop Support", "", BusinessCriticality.MEDIUM));

        Map<Priority, SlaPolicy> policies = new EnumMap<>(Priority.class);
        policies.put(Priority.P1, new SlaPolicy(Priority.P1, 5, 30));
        policies.put(Priority.P2, new SlaPolicy(Priority.P2, 15, 120));
        policies.put(Priority.P3, new SlaPolicy(Priority.P3, 60, 480));
        policies.put(Priority.P4, new SlaPolicy(Priority.P4, 240, 1440));

        IncidentFactory factory = new IncidentFactory(policies, new RuleBasedPriorityStrategy());

        team = List.of(
                new Technician("T1", "Ravi", "ravi@corp.com",
                        Set.of(categories.findById("NET"), categories.findById("HW")), 5),
                new Technician("T2", "Mira", "mira@corp.com",
                        Set.of(categories.findById("NET"), categories.findById("SW")), 5),
                new Technician("T3", "Sam", "sam@corp.com",
                        Set.of(categories.findById("HW"), categories.findById("ACC")), 5),
                new Technician("T4", "Amit", "amit@corp.com",
                        Set.of(categories.findById("SW"), categories.findById("ACC")), 5),
                new Technician("T5", "Neha", "neha@corp.com",
                        Set.of(categories.findById("HW"), categories.findById("NET"), categories.findById("SW")), 3));

        IncidentEventPublisher publisher = new IncidentEventPublisher();
        publisher.subscribe(new DbAuditObserver(new AuditRepository()));
        publisher.subscribe(new observer.NotificationObserver(List.of(
                new observer.ConsoleNotificationChannel(),
                new observer.EmailNotificationChannel(new observer.ExternalEmailClient(), "it-support@iitsm.com"),
                inAppNotifications)));

        incidentService = new IncidentService(
                factory, new LoadBasedAssignmentStrategy(), team, publisher, incidents);
    }

    // Rebuild a persisted incident (with its saved state) into the live map, so transitions survive a restart.
    public Incident rehydrate(String id) {
        IncidentRow row = incidents.findById(id);
        if (row == null) return null;
        return rehydrateFromRow(row);
    }

    public Incident rehydrateFromRow(IncidentRow row) {
        Service service = services.findById(row.serviceId());
        Category category = categories.findById(row.categoryId());
        User reporter = new Employee(row.reporterId(), row.reporterId(), row.reporterId() + "@iitsm.com");

        Technician tech = null;
        if (row.assignedTechnicianId() != null) {
            for (Technician t : team) {
                if (t.getId().equals(row.assignedTechnicianId())) { tech = t; break; }
            }
        }

        Instant ack = row.acknowledgedAt() == null ? null : Instant.parse(row.acknowledgedAt());
        Instant res = row.resolvedAt() == null ? null : Instant.parse(row.resolvedAt());

        Incident incident = new Incident(
                row.id(), row.title(), row.description(), service, category,
                Impact.valueOf(row.impact()), Urgency.valueOf(row.urgency()), row.affectedUsers(),
                reporter, tech, Priority.valueOf(row.priority()), Instant.parse(row.createdAt()),
                Instant.parse(row.responseDeadline()), Instant.parse(row.resolutionDeadline()),
                ack, res, IncidentState.fromName(row.status()));

        live.put(row.id(), incident);
        return incident;
    }
}