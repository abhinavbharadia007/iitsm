package service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import exception.NoAvailableTechnicianException;
import factory.IncidentFactory;
import model.BusinessCriticality;
import model.Category;
import model.Employee;
import model.Impact;
import model.Incident;
import model.IncidentRequest;
import model.Priority;
import model.Service;
import model.SlaPolicy;
import model.Technician;
import model.Urgency;
import observer.IncidentEvent;
import observer.IncidentEventPublisher;
import repository.IncidentRepository;
import strategy.AssignmentStrategy;
import strategy.LoadBasedAssignmentStrategy;
import strategy.RuleBasedPriorityStrategy;
import strategy.SkillBasedAssignmentStrategy;

// TC-10: assignment must fail cleanly when no technician is eligible.
class NoEligibleTechnicianTest {

    // Stands in for the SQLite repository so the test never touches iitsm.db and can show nothing was saved.
    static class RecordingRepository extends IncidentRepository {
        final List<String> savedIds = new ArrayList<>();

        @Override
        public void save(Incident incident) {
            savedIds.add(incident.getId());
        }

        @Override
        public int maxIdNumber() {
            return 0;
        }
    }

    private final Category net = new Category("NET", "Network");
    private final Category hw = new Category("HW", "Hardware");
    private final Category sw = new Category("SW", "Software");

    private RecordingRepository repository;
    private List<IncidentEvent> events;
    private IncidentEventPublisher publisher;
    private Incident incident;

    @BeforeEach
    void setUp() {
        repository = new RecordingRepository();
        events = new ArrayList<>();
        publisher = new IncidentEventPublisher();
        publisher.subscribe(events::add);

        Service service = new Service("SVC-5", "Network / VPN", "", BusinessCriticality.HIGH);
        IncidentRequest request = new IncidentRequest(
                "Cannot connect to VPN", "VPN down", service, net, Impact.MEDIUM, Urgency.MEDIUM, 1);
        Instant now = Instant.now();
        incident = new Incident("INC1", request, new Employee("asha", "asha", "asha@iitsm.com"),
                Priority.P3, now, now.plusSeconds(3600), now.plusSeconds(28800));
        incident.classify();
    }

    private IncidentService serviceFor(AssignmentStrategy strategy, List<Technician> team) {
        Map<Priority, SlaPolicy> policies = new EnumMap<>(Priority.class);
        for (Priority p : Priority.values())
            policies.put(p, new SlaPolicy(p, 10, 60));
        IncidentFactory factory = new IncidentFactory(policies, new RuleBasedPriorityStrategy());
        return new IncidentService(factory, strategy, team, publisher, repository);
    }

    static Stream<AssignmentStrategy> strategies() {
        return Stream.of(new LoadBasedAssignmentStrategy(), new SkillBasedAssignmentStrategy());
    }

    private void assertNothingAssigned(List<Technician> team, int... expectedLoads) {
        assertNull(incident.getAssignedTechnician(), "incident must have no technician");
        assertEquals("CLASSIFIED", incident.getStatus(), "incident must stay CLASSIFIED");
        assertTrue(repository.savedIds.isEmpty(), "nothing may be saved");
        assertTrue(events.isEmpty(), "no assignment event may be published");
        for (int i = 0; i < team.size(); i++)
            assertEquals(expectedLoads[i], team.get(i).getActiveIncidents(), "workload must not change");
    }

    @ParameterizedTest
    @MethodSource("strategies")
    void allSkilledTechniciansAtMaxWorkload(AssignmentStrategy strategy) {
        Technician a = new Technician("T1", "Ravi", "r@corp.com", Set.of(net, hw), 1);
        Technician b = new Technician("T2", "Mira", "m@corp.com", Set.of(net, sw), 2);
        a.assignOne();
        b.assignOne();
        b.assignOne();
        List<Technician> team = List.of(a, b);

        assertThrows(NoAvailableTechnicianException.class,
                () -> serviceFor(strategy, team).assign(incident, "meera"));

        assertNothingAssigned(team, 1, 2);
    }

    @ParameterizedTest
    @MethodSource("strategies")
    void noTechnicianHasTheCategorySkill(AssignmentStrategy strategy) {
        Technician a = new Technician("T1", "Ravi", "r@corp.com", Set.of(hw), 5);
        Technician b = new Technician("T3", "Sam", "s@corp.com", Set.of(sw), 5);
        List<Technician> team = List.of(a, b);

        NoAvailableTechnicianException e = assertThrows(NoAvailableTechnicianException.class,
                () -> serviceFor(strategy, team).assign(incident, "meera"));

        assertTrue(e.getMessage().contains("No technician"), "message should explain the failure");
        assertNothingAssigned(team, 0, 0);
    }

    @ParameterizedTest
    @MethodSource("strategies")
    void skilledTechnicianIsFullAndTheFreeOneLacksTheSkill(AssignmentStrategy strategy) {
        Technician skilledButFull = new Technician("T1", "Ravi", "r@corp.com", Set.of(net), 1);
        skilledButFull.assignOne();
        Technician freeButUnskilled = new Technician("T3", "Sam", "s@corp.com", Set.of(hw), 5);
        List<Technician> team = List.of(skilledButFull, freeButUnskilled);

        assertThrows(NoAvailableTechnicianException.class,
                () -> serviceFor(strategy, team).assign(incident, "meera"));

        assertNothingAssigned(team, 1, 0);
    }

    // Control: the same setup succeeds when one eligible technician exists, so the failures above are real.
    @ParameterizedTest
    @MethodSource("strategies")
    void assignmentSucceedsWhenAnEligibleTechnicianExists(AssignmentStrategy strategy) {
        Technician full = new Technician("T1", "Ravi", "r@corp.com", Set.of(net), 1);
        full.assignOne();
        Technician eligible = new Technician("T2", "Mira", "m@corp.com", Set.of(net), 3);
        List<Technician> team = List.of(full, eligible);

        Technician chosen = serviceFor(strategy, team).assign(incident, "meera");

        assertSame(eligible, chosen);
        assertSame(eligible, incident.getAssignedTechnician());
        assertEquals("ASSIGNED", incident.getStatus());
        assertEquals(1, eligible.getActiveIncidents());
        assertEquals(List.of("INC1"), repository.savedIds);
    }

    @Test
    void emptyTeamHasNoEligibleTechnician() {
        assertThrows(NoAvailableTechnicianException.class,
                () -> serviceFor(new LoadBasedAssignmentStrategy(), List.of()).assign(incident, "meera"));
        assertNothingAssigned(List.of());
    }
}
