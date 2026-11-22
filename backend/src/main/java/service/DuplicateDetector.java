package service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import model.Incident;

public class DuplicateDetector {
    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "the", "to", "is", "are", "was", "were", "be", "been", "not", "no",
            "in", "on", "of", "for", "and", "or", "it", "its", "my", "i", "me", "we", "can",
            "cannot", "cant", "t", "with", "at", "from", "this", "that", "has", "have", "had",
            "do", "does", "doesnt", "dont", "won", "wont", "again", "very");

    private final double threshold;

    public DuplicateDetector(double threshold) {
        this.threshold = threshold;
    }

    // Returns existing incidents whose description or title is similar enough to be a likely duplicate.
    public List<Incident> findSimilar(String description, List<Incident> existing) {
        List<Incident> matches = new ArrayList<>();
        Set<String> newWords = words(description);
        for (Incident inc : existing) {
            double best = Math.max(
                    similarity(newWords, words(inc.getDescription())),
                    similarity(newWords, words(inc.getTitle())));
            if (best >= threshold) {
                matches.add(inc);
            }
        }
        return matches;
    }

    // Lowercase, strip punctuation, drop filler words, and reduce words to a rough stem
    // so "connect" and "connection" count as the same word.
    private Set<String> words(String text) {
        Set<String> set = new HashSet<>();
        if (text == null) return set;
        for (String w : text.toLowerCase().replaceAll("[^a-z0-9]+", " ").split("\\s+")) {
            if (w.isBlank() || STOP_WORDS.contains(w)) continue;
            String stem = stem(w);
            if (!stem.isBlank()) set.add(stem);
        }
        return set;
    }

    private String stem(String w) {
        for (String suffix : new String[] {"ions", "ion", "ing", "ed"}) {
            if (w.endsWith(suffix) && w.length() - suffix.length() >= 3)
                return w.substring(0, w.length() - suffix.length());
        }
        if (w.endsWith("s") && !w.endsWith("ss") && w.length() > 3)
            return w.substring(0, w.length() - 1);
        return w;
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
