package observer;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class AuditObserver implements IncidentObserver {
    private final List<AuditRecord> log = new ArrayList<>();

    @Override
    public void onEvent(IncidentEvent event) {
        log.add(new AuditRecord(
                Instant.now(),
                event.getIncidentId(),
                event.getActorId(),
                event.getAction(),
                event.getFromStatus(),
                event.getToStatus()));
    }

    public List<AuditRecord> getLog() {
        return Collections.unmodifiableList(log);   // read-only view, like Technician's skills
    }
}