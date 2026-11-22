package service;

import java.util.ArrayList;
import java.util.List;

import exception.InvalidInputException;
import exception.NoAvailableTechnicianException;
import factory.IncidentFactory;
import model.Category;
import model.Incident;
import model.IncidentRequest;
import model.Technician;
import model.User;
import observer.IncidentEvent;
import observer.IncidentEventPublisher;
import repository.IncidentRepository;
import strategy.AssignmentStrategy;

public class IncidentService {
    private final IncidentFactory factory;
    private AssignmentStrategy assignmentStrategy;
    private final List<Technician> team;
    private final IncidentEventPublisher publisher;
    private final IncidentRepository incidentRepository;
    private int counter = 0;

    public IncidentService(IncidentFactory factory, AssignmentStrategy assignmentStrategy,
                           List<Technician> team, IncidentEventPublisher publisher,
                           IncidentRepository incidentRepository) {
        this.factory = factory;
        this.assignmentStrategy = assignmentStrategy;
        this.team = team;
        this.publisher = publisher;
        this.incidentRepository = incidentRepository;
        this.counter = incidentRepository.maxIdNumber();
    }

    public void setAssignmentStrategy(AssignmentStrategy strategy) {
        this.assignmentStrategy = strategy;
    }

    public AssignmentStrategy getAssignmentStrategy() {
        return this.assignmentStrategy;
    }

    public IncidentFactory getFactory() {
        return this.factory;
    }

    public Incident report(IncidentRequest request, User reporter) {
        String id = "INC" + (++counter);
        Incident incident = factory.create(id, request, reporter);
        publisher.publish(new IncidentEvent(id, reporter.getId(), "REPORT", "-", incident.getStatus()));
        incidentRepository.save(incident);
        return incident;
    }

    public void classify(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.classify();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "CLASSIFY", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void acknowledge(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.acknowledge();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "ACKNOWLEDGE", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void startWork(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.startWork();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "START_WORK", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public Technician assign(Incident incident, String actorId) {
        String from = incident.getStatus();
        Technician chosen = assignmentStrategy.assign(incident, team);
        incident.assign();
        incident.assignTo(chosen);
        chosen.assignOne();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "ASSIGN", from, incident.getStatus()));
        incidentRepository.save(incident);
        return chosen;
    }

    public void resolve(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.resolve();
        Technician tech = incident.getAssignedTechnician();
        if (tech != null) tech.completeOne();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "RESOLVE", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void verify(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.verify();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "VERIFY", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void close(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.close();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "CLOSE", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void reopen(Incident incident, String actorId) {
        String from = incident.getStatus();
        incident.reopen();
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "REOPEN", from, incident.getStatus()));
        incidentRepository.save(incident);
    }

    public void reassign(Incident incident, String actorId) {
        Technician current = incident.getAssignedTechnician();
        if (current == null)
            throw new InvalidInputException("Incident is not assigned yet");
        current.completeOne();
        List<Technician> candidates = new ArrayList<>(team);
        candidates.remove(current);
        try {
            Technician newTech = assignmentStrategy.assign(incident, candidates);
            newTech.assignOne();
            incident.assignTo(newTech);
            publisher.publish(new IncidentEvent(incident.getId(), actorId, "REASSIGN",
                    incident.getStatus(), incident.getStatus()));
            incidentRepository.save(incident);
        } catch (NoAvailableTechnicianException e) {
            current.assignOne();
            throw e;
        }
    }

    public void reclassify(Incident incident, Category newCategory, String actorId) {
        incident.reclassify(newCategory);
        publisher.publish(new IncidentEvent(incident.getId(), actorId, "RECLASSIFY",
                incident.getStatus(), incident.getStatus()));
        incidentRepository.save(incident);
    }
}