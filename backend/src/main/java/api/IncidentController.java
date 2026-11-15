package api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import repository.IncidentRepository;
import repository.IncidentRow;

@RestController
public class IncidentController {

    private final IncidentRepository incidents = new IncidentRepository();

    @GetMapping("/incidents")
    public List<IncidentRow> all() {
        return incidents.findAll();
    }
}