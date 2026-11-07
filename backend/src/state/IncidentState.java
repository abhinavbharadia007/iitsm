package state;
import exception.InvalidTransitionException;
import model.Incident;

public abstract class IncidentState {
    public abstract String getName();

    
    public IncidentState classify(Incident incident) {
        throw notAllowed("classify");
    }
    public IncidentState assign(Incident incident)
    {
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

    protected InvalidTransitionException notAllowed(String action) 
    {
    return new InvalidTransitionException(
        "Cannot " + action + " an incident in status " + getName());
    }
}
