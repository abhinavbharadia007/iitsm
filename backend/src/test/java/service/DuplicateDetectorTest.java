package service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

import model.BusinessCriticality;
import model.Category;
import model.Employee;
import model.Impact;
import model.Incident;
import model.IncidentRequest;
import model.Priority;
import model.Service;
import model.Urgency;

class DuplicateDetectorTest {

    private final DuplicateDetector detector = new DuplicateDetector(0.3);

    private Incident incident(String id, String title, String description) {
        Service service = new Service("SVC-5", "Network / VPN", "", BusinessCriticality.HIGH);
        IncidentRequest request = new IncidentRequest(description, title, service,
                new Category("NET", "Network"), Impact.MEDIUM, Urgency.MEDIUM, 1);
        Instant now = Instant.now();
        return new Incident(id, request, new Employee("asha", "asha", "asha@iitsm.com"),
                Priority.P3, now, now.plusSeconds(60), now.plusSeconds(600));
    }

    @Test
    void similarWordingIsFlaggedAsDuplicate() {
        Incident existing = incident("INC1", "VPN problem", "Cannot connect to VPN");
        List<Incident> matches = detector.findSimilar("VPN connection not working", List.of(existing));
        assertEquals(List.of(existing), matches);
    }

    @Test
    void unrelatedTextIsNotFlagged() {
        Incident existing = incident("INC1", "VPN problem", "Cannot connect to VPN");
        assertTrue(detector.findSimilar("Printer is out of toner on the third floor", List.of(existing)).isEmpty());
    }

    @Test
    void emptyDescriptionMatchesNothing() {
        Incident existing = incident("INC1", "VPN problem", "Cannot connect to VPN");
        assertTrue(detector.findSimilar("   ", List.of(existing)).isEmpty());
    }
}
