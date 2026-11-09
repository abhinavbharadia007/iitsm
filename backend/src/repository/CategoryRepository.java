package repository;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import exception.InvalidInputException;
import model.Category;

public class CategoryRepository {
    private final Map<String, Category> byId = new LinkedHashMap<>();

    public void add(Category category) {
        if (category == null)
            throw new InvalidInputException("Category is required");
        if (byId.containsKey(category.getId()))
            throw new InvalidInputException("Category already exists: " + category.getId());
        byId.put(category.getId(), category);
    }

    public Category findById(String id) {
        Category c = byId.get(id);
        if (c == null)
            throw new InvalidInputException("No category with id " + id);
        return c;
    }

    public List<Category> getAll() {
        return new ArrayList<>(byId.values());
    }
}