package model;
import java.util.*;

import exception.InvalidInputException;

public class Technician extends User {
    private final Set<Category> skills;
    private final int maxConcurrent;
    private int activeIncidents;

    public Technician(String id, String name, String email, Set<Category> skills, int maxConcurrent) {
        super(id, name, email);
        if (skills == null || skills.isEmpty())
            throw new InvalidInputException("Technician must have at least one skill");
        if (maxConcurrent <= 0)
            throw new InvalidInputException("maxConcurrent must be positive");
        this.skills = new HashSet<>(skills);
        this.maxConcurrent = maxConcurrent;
        this.activeIncidents = 0;
    }

    @Override
    public Role getRole() {
        return Role.TECHNICIAN;
    }

    public Set<Category> getSkills() { return Collections.unmodifiableSet(skills); }
    public int getActiveIncidents() { return activeIncidents; }
    public int getMaxConcurrent() { return maxConcurrent; }
    public boolean hasCapacity() { return activeIncidents < maxConcurrent; }

    public boolean hasSkill(Category category) {
        return skills.contains(category);
    }

    public void assignOne() {
        activeIncidents++;
    }

    public void completeOne() {
        if (activeIncidents > 0)
            activeIncidents--;
    }
}
