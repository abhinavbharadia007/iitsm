package observer;

import java.time.Instant;

public class AuditRecord {
    private final Instant at;
    private final String incidentId;
    private final String actorId;
    private final String action;
    private final String fromStatus;
    private final String toStatus;

    public AuditRecord(Instant at, String incidentId, String actorId,
                       String action, String fromStatus, String toStatus) {
        this.at = at;
        this.incidentId = incidentId;
        this.actorId = actorId;
        this.action = action;
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
    }

    public Instant getAt() { return at; }
    public String getIncidentId() { return incidentId; }
    public String getActorId() { return actorId; }
    public String getAction() { return action; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }

    @Override
    public String toString() {
        return incidentId + ": " + action + " by " + actorId
                + " (" + fromStatus + " -> " + toStatus + ")";
    }
}