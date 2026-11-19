package api;

public record CreateIncidentRequest(
        String description, String title, String serviceId, String categoryId,
        String impact, String urgency, int affectedUsers) {}