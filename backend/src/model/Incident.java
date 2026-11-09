package model;

import java.time.Instant;

import exception.InvalidInputException;
import state.IncidentState;
import state.NewState;

public class Incident {
    private final String id;
    private final String description;
    private final Priority priority;
    private final Instant createdAt;
    private final Instant responseDeadline;
    private final Instant resolutionDeadline;
    private Instant acknowledgedAt;   // null until acknowledged
    private Instant resolvedAt;       // null until resolved
    private IncidentState state = new NewState();

    public Incident(String id, String description, Priority priority,
                    Instant createdAt, Instant responseDeadline, Instant resolutionDeadline) {
        if (createdAt == null || responseDeadline == null || resolutionDeadline == null)
            throw new InvalidInputException("Incident timestamps are required");
        this.id = id;
        this.description = description;
        this.priority = priority;
        this.createdAt = createdAt;
        this.responseDeadline = responseDeadline;
        this.resolutionDeadline = resolutionDeadline;
    }

    public String getId() { return id; }
    public String getStatus() { return state.getName(); }
    public Priority getPriority() { return priority; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getResponseDeadline() { return responseDeadline; }
    public Instant getResolutionDeadline() { return resolutionDeadline; }
    public Instant getAcknowledgedAt() { return acknowledgedAt; }
    public Instant getResolvedAt() { return resolvedAt; }

    public void classify()  { state = state.classify(this); }
    public void assign()    { state = state.assign(this); }
    public void startWork() { state = state.startWork(this); }
    public void verify()    { state = state.verify(this); }
    public void close()     { state = state.close(this); }

    public void acknowledge() { acknowledge(Instant.now()); }
    public void acknowledge(Instant at) {
        state = state.acknowledge(this);
        acknowledgedAt = at;
    }

    public void resolve() { resolve(Instant.now()); }
    public void resolve(Instant at) {
        state = state.resolve(this);
        resolvedAt = at;
    }

    public boolean isResponseBreached(Instant now) {
        if (acknowledgedAt != null) {
            return acknowledgedAt.isAfter(responseDeadline);
        }
        return now.isAfter(responseDeadline);
    }

    public boolean isResolutionBreached(Instant now) {
        if (resolvedAt != null) {
            return resolvedAt.isAfter(resolutionDeadline);
        }
        return now.isAfter(resolutionDeadline);
    }
}