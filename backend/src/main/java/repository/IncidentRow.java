package repository;

public record IncidentRow(
        String id, String title, String description, String serviceId, String categoryId,
        String impact, String urgency, int affectedUsers, String priority,
        String status, String reporterId, String assignedTechnicianId,
        String createdAt, String responseDeadline, String resolutionDeadline,
        String acknowledgedAt, String resolvedAt) {}