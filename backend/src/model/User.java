package model;

import exception.InvalidInputException;

public abstract class User {
    private final String id;
    private final String name;
    private final String email;

    protected User(String id, String name, String email) {
        if (id == null || id.isBlank())
            throw new InvalidInputException("User id is required");
        if (name == null || name.isBlank())
            throw new InvalidInputException("User name is required");
        if (email == null || email.isBlank())
            throw new InvalidInputException("User email is required");
        this.id = id;
        this.name = name;
        this.email = email;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }

    public abstract Role getRole();
}