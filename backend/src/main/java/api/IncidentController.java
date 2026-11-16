package api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;

import model.Category;
import model.Employee;
import model.Impact;
import model.Incident;
import model.IncidentRequest;
import model.Service;
import model.Urgency;
import model.User;
import repository.IncidentRow;

@RestController
public class IncidentController {

    private final Backend backend = new Backend();

    @GetMapping("/incidents")
    public List<IncidentRow> all(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String serviceId,
            @RequestParam(required = false) String technicianId) {
        return backend.incidents.search(status, priority, categoryId, serviceId, technicianId);
    }

    @GetMapping("/incidents/{id}")
    public IncidentRow byId(@PathVariable String id) {
        return backend.incidents.findById(id);
    }

    @PostMapping("/incidents")
    public IncidentRow create(@RequestBody CreateIncidentRequest body) {
        Service service = backend.services.findById(body.serviceId());
        Category category = backend.categories.findById(body.categoryId());
        IncidentRequest request = new IncidentRequest(
                body.description(), service, category,
                Impact.valueOf(body.impact()), Urgency.valueOf(body.urgency()), body.affectedUsers());

        User reporter = new Employee("EMP-1", "Asha", "asha@corp.com"); // auth will supply this later
        Incident created = backend.incidentService.report(request, reporter);
        return backend.incidents.findById(created.getId());
    }
}