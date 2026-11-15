package repository;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import exception.InvalidInputException;
import model.Service;

public class ServiceRepository {
    private final Map<String, Service> byId = new LinkedHashMap<>();

    public void add(Service service) { byId.put(service.getId(), service); }

    public Service findById(String id) {
        Service s = byId.get(id);
        if (s == null) throw new InvalidInputException("No service with id " + id);
        return s;
    }

    public List<Service> getAll() { return new ArrayList<>(byId.values()); }
}