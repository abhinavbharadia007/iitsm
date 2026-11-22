package repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

import db.Database;
import model.Incident;

public class IncidentRepository {

    private static final String[] SAVE_COLUMNS = {
            "id", "description", "service_id", "category_id", "impact", "urgency", "affected_users",
            "priority", "status", "reporter_id", "assigned_technician_id", "created_at",
            "response_deadline", "resolution_deadline", "acknowledged_at", "resolved_at", "title"};

    // SQLite replaces a row with INSERT OR REPLACE; PostgreSQL needs an explicit upsert on the id key.
    static String saveSql(boolean postgres) {
        String columns = String.join(", ", SAVE_COLUMNS);
        String placeholders = String.join(",", java.util.Collections.nCopies(SAVE_COLUMNS.length, "?"));
        if (!postgres)
            return "INSERT OR REPLACE INTO incidents (" + columns + ") VALUES (" + placeholders + ")";
        StringBuilder updates = new StringBuilder();
        for (String column : SAVE_COLUMNS) {
            if (column.equals("id")) continue;
            if (updates.length() > 0) updates.append(", ");
            updates.append(column).append(" = EXCLUDED.").append(column);
        }
        return "INSERT INTO incidents (" + columns + ") VALUES (" + placeholders + ") "
                + "ON CONFLICT (id) DO UPDATE SET " + updates;
    }

    public void save(Incident incident) {
        String sql = saveSql(Database.isPostgres());
        try (Connection c = Database.connect();
                PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, incident.getId());
            ps.setString(2, incident.getDescription());
            ps.setString(3, incident.getService().getId());
            ps.setString(4, incident.getCategory().getId());
            ps.setString(5, incident.getImpact().name());
            ps.setString(6, incident.getUrgency().name());
            ps.setInt(7, incident.getAffectedUsers());
            ps.setString(8, incident.getPriority().name());
            ps.setString(9, incident.getStatus());
            ps.setString(10, incident.getReporter().getId());
            ps.setString(11, incident.getAssignedTechnician() == null
                    ? null
                    : incident.getAssignedTechnician().getId());
            ps.setString(12, incident.getCreatedAt().toString());
            ps.setString(13, incident.getResponseDeadline().toString());
            ps.setString(14, incident.getResolutionDeadline().toString());
            ps.setString(15, incident.getAcknowledgedAt() == null
                    ? null
                    : incident.getAcknowledgedAt().toString());
            ps.setString(16, incident.getResolvedAt() == null
                    ? null
                    : incident.getResolvedAt().toString());
            ps.setString(17, incident.getTitle());
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new RuntimeException("Could not save incident", e);
        }
    }

        // Highest existing incident number, e.g. 7 if the top id is INC7. Returns 0 if the table is empty.
    public int maxIdNumber() {
        String sql = "SELECT MAX(CAST(SUBSTR(id, 4) AS INTEGER)) AS maxId FROM incidents";
        try (Connection c = Database.connect();
                PreparedStatement ps = c.prepareStatement(sql);
                ResultSet rs = ps.executeQuery()) {
            if (rs.next())
                return rs.getInt("maxId");   // 0 when there are no rows
        } catch (SQLException e) {
            throw new RuntimeException("Could not read max incident id", e);
        }
        return 0;
    }

    public IncidentRow findById(String id) {
        String sql = "SELECT * FROM incidents WHERE id = ?";
        try (Connection c = Database.connect();
                PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? map(rs) : null;
            }
        } catch (SQLException e) {
            throw new RuntimeException("Could not load incident", e);
        }
    }

    public List<IncidentRow> findAll() {
        String sql = "SELECT * FROM incidents ORDER BY id";
        List<IncidentRow> rows = new ArrayList<>();
        try (Connection c = Database.connect();
                PreparedStatement ps = c.prepareStatement(sql);
                ResultSet rs = ps.executeQuery()) {
            while (rs.next())
                rows.add(map(rs));
        } catch (SQLException e) {
            throw new RuntimeException("Could not load incidents", e);
        }
        return rows;
    }

    public List<IncidentRow> search(String status, String priority, String categoryId,
            String serviceId, String technicianId) {
        StringBuilder sql = new StringBuilder("SELECT * FROM incidents WHERE 1=1");
        List<String> params = new ArrayList<>();
        if (status != null) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        if (priority != null) {
            sql.append(" AND priority = ?");
            params.add(priority);
        }
        if (categoryId != null) {
            sql.append(" AND category_id = ?");
            params.add(categoryId);
        }
        if (serviceId != null) {
            sql.append(" AND service_id = ?");
            params.add(serviceId);
        }
        if (technicianId != null) {
            sql.append(" AND assigned_technician_id = ?");
            params.add(technicianId);
        }
        sql.append(" ORDER BY id");

        List<IncidentRow> rows = new ArrayList<>();
        try (Connection c = Database.connect();
                PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++)
                ps.setString(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next())
                    rows.add(map(rs));
            }
        } catch (SQLException e) {
            throw new RuntimeException("Could not search incidents", e);
        }
        return rows;
    }

    private IncidentRow map(ResultSet rs) throws SQLException {
        return new IncidentRow(
                rs.getString("id"), rs.getString("title"), rs.getString("description"),
                rs.getString("service_id"), rs.getString("category_id"), rs.getString("impact"),
                rs.getString("urgency"), rs.getInt("affected_users"), rs.getString("priority"),
                rs.getString("status"), rs.getString("reporter_id"), rs.getString("assigned_technician_id"),
                rs.getString("created_at"), rs.getString("response_deadline"),
                rs.getString("resolution_deadline"), rs.getString("acknowledged_at"),
                rs.getString("resolved_at"));
    }
}