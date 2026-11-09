package factory;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import exception.InvalidInputException;
import model.Incident;
import model.Priority;
import model.SlaPolicy;

public class IncidentFactory {
    private final Map<Priority, SlaPolicy> policies;

    public IncidentFactory(Map<Priority, SlaPolicy> policies) {
        if (policies == null)
            throw new InvalidInputException("SLA policies are required");
        this.policies = policies;
    }

    public Incident create(String id, String description, Priority priority) {
        SlaPolicy policy = policies.get(priority);
        if (policy == null)
            throw new InvalidInputException("No SLA policy for priority " + priority);
        Instant now = Instant.now();
        return new Incident(id, description, priority, now,
                now.plus(Duration.ofMinutes(policy.getResponseMinutes())),
                now.plus(Duration.ofMinutes(policy.getResolutionMinutes())));
    }
}