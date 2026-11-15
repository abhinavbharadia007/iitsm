package repository;

import java.time.Instant;

import observer.AuditRecord;
import observer.IncidentEvent;
import observer.IncidentObserver;

public class DbAuditObserver implements IncidentObserver {
    private final AuditRepository repository;

    public DbAuditObserver(AuditRepository repository) {
        this.repository = repository;
    }

    @Override
    public void onEvent(IncidentEvent event) {
        repository.save(new AuditRecord(
                Instant.now(),
                event.getIncidentId(),
                event.getActorId(),
                event.getAction(),
                event.getFromStatus(),
                event.getToStatus()));
    }
}