package db;

import java.net.URI;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

public class Database {
    private static final String SQLITE_DEFAULT = "jdbc:sqlite:iitsm.db";
    private static final Properties CREDENTIALS = new Properties();
    private static final String URL;
    private static final boolean POSTGRES;

    // DATABASE_URL picks PostgreSQL; when it is unset or not a PostgreSQL URL we stay on local SQLite.
    static {
        String configured = System.getenv("DATABASE_URL");
        String url = configured == null || configured.isBlank()
                ? SQLITE_DEFAULT
                : toJdbcUrl(configured.trim(), CREDENTIALS);
        if (url.startsWith("jdbc:postgresql://")) {
            POSTGRES = true;
        } else {
            POSTGRES = false;
            if (!url.startsWith("jdbc:sqlite:"))
                url = SQLITE_DEFAULT;
        }
        URL = url;
    }

    public static boolean isPostgres() {
        return POSTGRES;
    }

    // Render hands out postgres://user:pass@host/db; the JDBC driver wants jdbc:postgresql://host:port/db
    // with the credentials passed separately.
    static String toJdbcUrl(String url, Properties credentials) {
        if (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))
            return url;
        URI uri = URI.create(url);
        if (uri.getUserInfo() != null) {
            String[] parts = uri.getUserInfo().split(":", 2);
            credentials.setProperty("user", parts[0]);
            if (parts.length > 1)
                credentials.setProperty("password", parts[1]);
        }
        int port = uri.getPort() == -1 ? 5432 : uri.getPort();
        String query = uri.getQuery();
        // Render's external hostnames contain dots and require SSL; the internal short hostname does not.
        if (uri.getHost().contains(".") && (query == null || !query.contains("sslmode")))
            query = query == null ? "sslmode=require" : query + "&sslmode=require";
        return "jdbc:postgresql://" + uri.getHost() + ":" + port + uri.getPath()
                + (query == null ? "" : "?" + query);
    }

    public static Connection connect() {
        try {
            return DriverManager.getConnection(URL, CREDENTIALS);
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
        String auditId = POSTGRES ? "id SERIAL PRIMARY KEY" : "id INTEGER PRIMARY KEY AUTOINCREMENT";
        String audit = """
            CREATE TABLE IF NOT EXISTS audit_records (
                %s,
                incident_id TEXT,
                actor_id TEXT,
                action TEXT,
                from_status TEXT,
                to_status TEXT,
                at TEXT
            )""".formatted(auditId);
        try (Connection c = connect(); Statement s = c.createStatement()) {
            s.execute(incidents);
            s.execute(audit);
        } catch (SQLException e) {
            throw new RuntimeException("Could not create schema", e);
        }
        System.out.println("Database ready: " + (POSTGRES ? "PostgreSQL" : "SQLite"));
    }
}
