package model;

public class Employee extends User {

    public Employee(String id, String name, String email) {
        super(id, name, email);
    }

    @Override
    public Role getRole() {
        return Role.EMPLOYEE;
    }
}
