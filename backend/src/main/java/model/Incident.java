package model;

import java.time.Instant;
import model.Category;
import exception.InvalidInputException;
import state.IncidentState;
import state.NewState;

public class Incident {
    private final String id;
    private final String description;
    private final String title;
    private final Service service;
    private final Impact impact;
    private final Urgency urgency;
    private final int affectedUsers;
    private Category category;
    private final User reporter;
    private Technician assignedTechnician;
    private final Priority priority;
    private final Instant createdAt;
    private final Instant responseDeadline;
    private final Instant resolutionDeadline;
    private Instant acknowledgedAt;
    private Instant resolvedAt;
    private IncidentState state = new NewState();

    public Incident(String id, IncidentRequest request, User reporter, Priority priority,
            Instant createdAt, Instant responseDeadline, Instant resolutionDeadline) {
        if (id == null || id.isBlank())
            throw new InvalidInputException("Incident id is required");
        if (request == null)
            throw new InvalidInputException("Incident request is required");
        if (priority == null)
            throw new InvalidInputException("Priority is required");
        if (createdAt == null || responseDeadline == null || resolutionDeadline == null)
            throw new InvalidInputException("Incident timestamps are required");
        if (reporter == null)
            throw new InvalidInputException("Incident reporter is required");
        this.id = id;
        this.reporter = reporter;
        this.description = request.getDescription();
        this.title = request.getTitle();
        this.service = request.getService();
        this.impact = request.getImpact();
        this.urgency = request.getUrgency();
        this.affectedUsers = request.getAffectedUsers();
        this.category = request.getCategory();
        this.priority = priority;
        this.createdAt = createdAt;
        this.responseDeadline = responseDeadline;
        this.resolutionDeadline = resolutionDeadline;
    }

    public Incident(String id, String title, String description, Service service, Category category,
            Impact impact, Urgency urgency, int affectedUsers, User reporter,
            Technician assignedTechnician, Priority priority, Instant createdAt,
            Instant responseDeadline, Instant resolutionDeadline,
            Instant acknowledgedAt, Instant resolvedAt, IncidentState state) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.service = service;
        this.category = category;
        this.impact = impact;
        this.urgency = urgency;
        this.affectedUsers = affectedUsers;
        this.reporter = reporter;
        this.assignedTechnician = assignedTechnician;
        this.priority = priority;
        this.createdAt = createdAt;
        this.responseDeadline = responseDeadline;
        this.resolutionDeadline = resolutionDeadline;
        this.acknowledgedAt = acknowledgedAt;
        this.resolvedAt = resolvedAt;
        this.state = state;
    }

    public String getId() {
        return id;
    }

    public String getDescription() {
        return description;
    }

    public String getTitle() {
        return title;
    }

    public Service getService() {
        return service;
    }

    public Impact getImpact() {
        return impact;
    }

    public Urgency getUrgency() {
        return urgency;
    }

    public int getAffectedUsers() {
        return affectedUsers;
    }

    public Category getCategory() {
        return category;
    }

    public Priority getPriority() {
        return priority;
    }

    public String getStatus() {
        return state.getName();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getResponseDeadline() {
        return responseDeadline;
    }

    public Instant getResolutionDeadline() {
        return resolutionDeadline;
    }

    public Instant getAcknowledgedAt() {
        return acknowledgedAt;
    }

    public Instant getResolvedAt() {
        return resolvedAt;
    }

    public User getReporter() {
        return reporter;
    }

    public Technician getAssignedTechnician() {
        return assignedTechnician;
    }

    public void assignTo(Technician technician) {
        this.assignedTechnician = technician;
    }

    public void classify() {
        state = state.classify(this);
    }

    public void assign() {
        state = state.assign(this);
    }

    public void startWork() {
        state = state.startWork(this);
    }

    public void verify() {
        state = state.verify(this);
    }

    public void close() {
        state = state.close(this);
    }

    public void acknowledge() {
        acknowledge(Instant.now());
    }

    public void acknowledge(Instant at) {
        state = state.acknowledge(this);
        acknowledgedAt = at;
    }

    public void resolve() {
        resolve(Instant.now());
    }

    public void resolve(Instant at) {
        state = state.resolve(this);
        resolvedAt = at;
    }

    public void reopen() {
        state = state.reopen(this);
        this.resolvedAt = null;
    }

    public void reclassify(Category newCategory) {
        this.category = newCategory;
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