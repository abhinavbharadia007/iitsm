package model;

import exception.InvalidInputException;

public class Category {
    private final String id;
    private final String name;

    public Category(String id, String name) {
        if (id == null || id.isBlank())
            throw new InvalidInputException("Category id is required");
        if (name == null || name.isBlank())
            throw new InvalidInputException("Category name is required");
        this.id = id;
        this.name = name;
    }

    public String getId() { return id; }
    public String getName() { return name; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Category other = (Category) o;
        return id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return name;
    }
}