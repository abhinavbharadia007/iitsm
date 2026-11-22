package repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class IncidentRepositorySqlTest {

    @Test
    void sqliteUsesInsertOrReplaceWithSeventeenPlaceholders() {
        String sql = IncidentRepository.saveSql(false);
        assertTrue(sql.startsWith("INSERT OR REPLACE INTO incidents (id, description,"));
        assertFalse(sql.contains("ON CONFLICT"));
        assertEquals(17, sql.chars().filter(ch -> ch == '?').count());
    }

    @Test
    void postgresUsesUpsertThatUpdatesEveryColumnExceptId() {
        String sql = IncidentRepository.saveSql(true);
        assertTrue(sql.startsWith("INSERT INTO incidents (id, description,"));
        assertFalse(sql.contains("INSERT OR REPLACE"));
        assertTrue(sql.contains("ON CONFLICT (id) DO UPDATE SET description = EXCLUDED.description"));
        assertTrue(sql.contains("status = EXCLUDED.status"));
        assertTrue(sql.contains("assigned_technician_id = EXCLUDED.assigned_technician_id"));
        assertTrue(sql.endsWith("title = EXCLUDED.title"));
        assertFalse(sql.contains("id = EXCLUDED.id"));
        assertEquals(17, sql.chars().filter(ch -> ch == '?').count());
    }
}
