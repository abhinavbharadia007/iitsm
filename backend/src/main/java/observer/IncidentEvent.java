package observer;

public class IncidentEvent {
    private final String incidentId;
    private final String actorId;
    private final String action;
    private final String fromStatus;
    private final String toStatus;

    public IncidentEvent(String incidentId, String actorId, String action,
                         String fromStatus, String toStatus) {
        this.incidentId = incidentId;
        this.actorId = actorId;
        this.action = action;
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
    }

    public String getIncidentId() { return incidentId; }
    public String getActorId() { return actorId; }
    public String getAction() { return action; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
}