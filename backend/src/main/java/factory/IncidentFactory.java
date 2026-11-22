package factory;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import exception.InvalidInputException;
import model.Incident;
import model.IncidentRequest;
import model.Priority;
import model.SlaPolicy;
import model.User;
import strategy.PriorityStrategy;

public class IncidentFactory {
    private final Map<Priority, SlaPolicy> policies;
    private final PriorityStrategy priorityStrategy;

    public Map<Priority, SlaPolicy> getPolicies() { return policies; }
    public PriorityStrategy getPriorityStrategy() { return priorityStrategy; }

    public IncidentFactory(Map<Priority, SlaPolicy> policies, PriorityStrategy priorityStrategy) {
        if (policies == null)
            throw new InvalidInputException("SLA policies are required");
        if (priorityStrategy == null)
            throw new InvalidInputException("Priority strategy is required");
        this.policies = policies;
        this.priorityStrategy = priorityStrategy;
    }

    public Incident create(String id, IncidentRequest request, User reporter) {
        Priority priority = priorityStrategy.calculate(
                request.getImpact(),
                request.getUrgency(),
                request.getService().getCriticality(),
                request.getAffectedUsers());

        SlaPolicy policy = policies.get(priority);
        if (policy == null)
            throw new InvalidInputException("No SLA policy for priority " + priority);

        Instant now = Instant.now();
        Instant responseDeadline = now.plus(Duration.ofMinutes(policy.getResponseMinutes()));
        Instant resolutionDeadline = now.plus(Duration.ofMinutes(policy.getResolutionMinutes()));

        return new Incident(id, request, reporter, priority, now, responseDeadline, resolutionDeadline);
    }
}