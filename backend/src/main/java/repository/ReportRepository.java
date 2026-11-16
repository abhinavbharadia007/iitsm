package repository;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import db.Database;

public class ReportRepository {

    public record Overview(int total, int open, int critical, int resolved) {}
    public record Count(String id, int count) {}

    public Overview overview() {
        String sql = "SELECT COUNT(*) AS total, "
                + "SUM(CASE WHEN status NOT IN ('RESOLVED','VERIFIED','CLOSED') THEN 1 ELSE 0 END) AS open_count, "
                + "SUM(CASE WHEN priority = 'P1' THEN 1 ELSE 0 END) AS critical, "
                + "SUM(CASE WHEN status IN ('RESOLVED','VERIFIED','CLOSED') THEN 1 ELSE 0 END) AS resolved "
                + "FROM incidents";
        try (Connection c = Database.connect();
             Statement s = c.createStatement();
             ResultSet rs = s.executeQuery(sql)) {
            rs.next();
            return new Overview(rs.getInt("total"), rs.getInt("open_count"),
                    rs.getInt("critical"), rs.getInt("resolved"));
        } catch (SQLException e) {
            throw new RuntimeException("Could not build overview", e);
        }
    }

    public List<Count> technicianWorkload() {
        return counts("SELECT assigned_technician_id AS id, COUNT(*) AS n FROM incidents "
                + "WHERE assigned_technician_id IS NOT NULL GROUP BY assigned_technician_id ORDER BY n DESC");
    }

    public List<Count> serviceAnalysis() {
        return counts("SELECT service_id AS id, COUNT(*) AS n FROM incidents "
                + "GROUP BY service_id ORDER BY n DESC");
    }

    private List<Count> counts(String sql) {
        List<Count> list = new ArrayList<>();
        try (Connection c = Database.connect();
             Statement s = c.createStatement();
             ResultSet rs = s.executeQuery(sql)) {
            while (rs.next()) list.add(new Count(rs.getString("id"), rs.getInt("n")));
        } catch (SQLException e) {
            throw new RuntimeException("Could not build report", e);
        }
        return list;
    }
}