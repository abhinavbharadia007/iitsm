package api;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CatalogController {

    public record NamedItem(String id, String name) {}

    private final Backend backend;

    public CatalogController(Backend backend) {
        this.backend = backend;
    }

    @GetMapping("/services")
    public List<NamedItem> services() {
        return backend.services.getAll().stream()
                .map(s -> new NamedItem(s.getId(), s.getName()))
                .toList();
    }

    public record TechnicianItem(String id, String name, List<String> skills) {}

    @GetMapping("/technicians")
    public List<TechnicianItem> technicians() {
        return backend.team.stream()
                .map(t -> new TechnicianItem(t.getId(), t.getName(),
                        t.getSkills().stream().map(model.Category::getName).sorted().toList()))
                .toList();
    }

    @GetMapping("/categories")
    public List<NamedItem> categories() {
        return backend.categories.getAll().stream()
                .map(c -> new NamedItem(c.getId(), c.getName()))
                .toList();
    }
}
