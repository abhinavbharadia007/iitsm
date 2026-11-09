package model;

import exception.InvalidInputException;

public class Service {
    private final String id;
    private final String name;
    private final String description;
    private final BusinessCriticality criticality;

    public Service(String id, String name, String description,
                   BusinessCriticality criticality) {
        if (id == null || id.isBlank())
            throw new InvalidInputException("Service id is required");
        if (name == null || name.isBlank())
            throw new InvalidInputException("Service name is required");
        if (criticality == null)
            throw new InvalidInputException("Service criticality is required");
        this.id = id;
        this.name = name;
        this.description = description;
        this.criticality = criticality;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public BusinessCriticality getCriticality() { return criticality; }
}