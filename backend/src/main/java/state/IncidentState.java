package state;

import exception.InvalidTransitionException;
import model.Incident;

public abstract class IncidentState {
    public abstract String getName();

    public static IncidentState fromName(String name) {
        return switch (name) {
            case "NEW" -> new NewState();
            case "CLASSIFIED" -> new ClassifiedState();
            case "ASSIGNED" -> new AssignedState();
            case "ACKNOWLEDGED" -> new AcknowledgedState();
            case "IN_PROGRESS" -> new InProgressState();
            case "RESOLVED" -> new ResolvedState();
            case "VERIFIED" -> new VerifiedState();
            case "CLOSED" -> new ClosedState();
            default -> throw new IllegalArgumentException("Unknown status: " + name);
        };
    }

    public IncidentState classify(Incident incident) {
        throw notAllowed("classify");
    }

    public IncidentState assign(Incident incident) {
        throw notAllowed("assign");
    }

    public IncidentState acknowledge(Incident incident) {
        throw notAllowed("acknowledge");
    }

    public IncidentState startWork(Incident incident) {
        throw notAllowed("startWork");
    }

    public IncidentState resolve(Incident incident) {
        throw notAllowed("resolve");
    }

    public IncidentState verify(Incident incident) {
        throw notAllowed("verify");
    }

    public IncidentState close(Incident incident) {
        throw notAllowed("close");
    }

    public IncidentState reopen(Incident incident) {
        throw notAllowed("reopen");
    }

    protected InvalidTransitionException notAllowed(String action) {
        return new InvalidTransitionException(
                "Cannot " + action + " an incident in status " + getName());
    }
}
