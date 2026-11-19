package db;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

public class Database {
    private static final String URL = "jdbc:sqlite:iitsm.db";

    public static Connection connect() {
        try {
            return DriverManager.getConnection(URL);
        } catch (SQLException e) {
            throw new RuntimeException("Could not connect to the database", e);
        }
    }

    public static void createSchema() {
        String incidents = """
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                description TEXT NOT NULL,
                title TEXT,
                service_id TEXT,
                category_id TEXT,
                impact TEXT,
                urgency TEXT,
                affected_users INTEGER,
                priority TEXT,
                status TEXT,
                reporter_id TEXT,
                assigned_technician_id TEXT,
                created_at TEXT,
                response_deadline TEXT,
                resolution_deadline TEXT,
                acknowledged_at TEXT,
                resolved_at TEXT
            )""";
        String audit = """
            CREATE TABLE IF NOT EXISTS audit_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id TEXT,
                actor_id TEXT,
                action TEXT,
                from_status TEXT,
                to_status TEXT,
                at TEXT
            )""";
        try (Connection c = connect(); Statement s = c.createStatement()) {
            s.execute(incidents);
            s.execute(audit);
        } catch (SQLException e) {
            throw new RuntimeException("Could not create schema", e);
        }
    }
}