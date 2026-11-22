package db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Properties;

import org.junit.jupiter.api.Test;

class DatabaseUrlTest {

    @Test
    void renderInternalUrlBecomesJdbcWithSeparateCredentials() {
        Properties creds = new Properties();
        String url = Database.toJdbcUrl("postgres://iitsm_user:s3cret@dpg-abc123-a/iitsm", creds);
        assertEquals("jdbc:postgresql://dpg-abc123-a:5432/iitsm", url);
        assertEquals("iitsm_user", creds.getProperty("user"));
        assertEquals("s3cret", creds.getProperty("password"));
    }

    @Test
    void externalHostGetsSslAndExplicitPortIsKept() {
        Properties creds = new Properties();
        String url = Database.toJdbcUrl("postgresql://u:p%40ss@dpg-abc123-a.oregon-postgres.render.com:5433/iitsm", creds);
        assertEquals("jdbc:postgresql://dpg-abc123-a.oregon-postgres.render.com:5433/iitsm?sslmode=require", url);
        assertEquals("p@ss", creds.getProperty("password"));
    }

    @Test
    void jdbcPostgresUrlIsLeftAlone() {
        Properties creds = new Properties();
        String jdbc = "jdbc:postgresql://db.example.com:5432/iitsm?user=a&password=b";
        assertEquals(jdbc, Database.toJdbcUrl(jdbc, creds));
        assertNull(creds.getProperty("user"));
    }

    @Test
    void sqliteUrlIsLeftAlone() {
        assertEquals("jdbc:sqlite:iitsm.db", Database.toJdbcUrl("jdbc:sqlite:iitsm.db", new Properties()));
    }
}
