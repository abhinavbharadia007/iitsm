package model;

import exception.InvalidInputException;

public class SlaPolicy {
    private final Priority priority;
    private final int responseMinutes;
    private final int resolutionMinutes;

    public SlaPolicy(Priority priority, int responseMinutes, int resolutionMinutes) {
        if (priority == null)
            throw new InvalidInputException("SLA policy priority is required");
        if (responseMinutes <= 0 || resolutionMinutes <= 0)
            throw new InvalidInputException("SLA targets must be positive");
        if (resolutionMinutes < responseMinutes)
            throw new InvalidInputException(
                "Resolution target cannot be shorter than the response target");
        this.priority = priority;
        this.responseMinutes = responseMinutes;
        this.resolutionMinutes = resolutionMinutes;
    }

    public Priority getPriority() { return priority; }
    public int getResolutionMinutes() { return resolutionMinutes; }
    public int getResponseMinutes() { return responseMinutes; }
}
