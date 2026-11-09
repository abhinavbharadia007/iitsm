package model;

import exception.InvalidInputException;

public class IncidentRequest {
    private final String description;
    private final Service service;
    private final Category category;
    private final Impact impact;
    private final Urgency urgency;
    private final int affectedUsers;

    public IncidentRequest(String description, Service service, Category category,
                           Impact impact, Urgency urgency, int affectedUsers) {
        if (description == null || description.isBlank())
            throw new InvalidInputException("Incident description is required");
        if (service == null)
            throw new InvalidInputException("Affected service is required");
        if (category == null)
            throw new InvalidInputException("Incident category is required");
        if (impact == null)
            throw new InvalidInputException("Impact is required");
        if (urgency == null)
            throw new InvalidInputException("Urgency is required");
        if (affectedUsers < 0)
            throw new InvalidInputException("Affected users cannot be negative");
        this.description = description;
        this.service = service;
        this.category = category;
        this.impact = impact;
        this.urgency = urgency;
        this.affectedUsers = affectedUsers;
    }

    public String getDescription() { return description; }
    public Service getService() { return service; }
    public Category getCategory() { return category; }
    public Impact getImpact() { return impact; }
    public Urgency getUrgency() { return urgency; }
    public int getAffectedUsers() { return affectedUsers; }
}