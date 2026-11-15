package api;

public record CreateIncidentRequest(
        String description, String serviceId, String categoryId,
        String impact, String urgency, int affectedUsers) {}