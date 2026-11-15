package service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import model.Incident;

public class DuplicateDetector {
    private final double threshold;

    public DuplicateDetector(double threshold) {
        this.threshold = threshold;
    }

    // Returns existing incidents whose description is similar enough to be a likely duplicate.
    public List<Incident> findSimilar(String description, List<Incident> existing) {
        List<Incident> matches = new ArrayList<>();
        Set<String> newWords = words(description);
        for (Incident inc : existing) {
            if (similarity(newWords, words(inc.getDescription())) >= threshold) {
                matches.add(inc);
            }
        }
        return matches;
    }

    // Split text into a set of lowercase words.
    private Set<String> words(String text) {
        Set<String> set = new HashSet<>();
        for (String w : text.toLowerCase().split("\\s+")) {
            if (!w.isBlank()) set.add(w);
        }
        return set;
    }

    private double similarity(Set<String> a, Set<String> b) {
        if (a.isEmpty() || b.isEmpty()) return 0.0;
        Set<String> both = new HashSet<>(a);
        both.retainAll(b);
        Set<String> either = new HashSet<>(a);
        either.addAll(b);
        return (double) both.size() / either.size();
    }
}