package repository;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import db.Database;
import observer.AuditRecord;

public class AuditRepository {

    public void save(AuditRecord record) {
        String sql = "INSERT INTO audit_records "
                + "(incident_id, actor_id, action, from_status, to_status, at) "
                + "VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection c = Database.connect();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, record.getIncidentId());
            ps.setString(2, record.getActorId());
            ps.setString(3, record.getAction());
            ps.setString(4, record.getFromStatus());
            ps.setString(5, record.getToStatus());
            ps.setString(6, record.getAt().toString());
            ps.executeUpdate();
        } catch (SQLException e) {
            throw new RuntimeException("Could not save audit record", e);
        }
    }

    public List<AuditRecord> findByIncident(String incidentId) {
        String sql = "SELECT incident_id, actor_id, action, from_status, to_status, at "
                + "FROM audit_records WHERE incident_id = ? ORDER BY id";
        List<AuditRecord> records = new ArrayList<>();
        try (Connection c = Database.connect();
             PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, incidentId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    records.add(new AuditRecord(
                            Instant.parse(rs.getString("at")),
                            rs.getString("incident_id"),
                            rs.getString("actor_id"),
                            rs.getString("action"),
                            rs.getString("from_status"),
                            rs.getString("to_status")));
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Could not load audit records", e);
        }
        return records;
    }
}