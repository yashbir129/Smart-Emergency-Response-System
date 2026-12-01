package com.emergency.system.service;

import com.emergency.system.algorithm.DijkstraAlgorithm;
import com.emergency.system.dto.EmergencyGuidance;
import com.emergency.system.dto.EmergencyGuidanceRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class EmergencyGuidanceService {

    private static final Set<String> EXITS = Set.of("North Exit", "Main Gate", "South Exit");
    private static final Set<String> EMERGENCY_TYPES = Set.of(
            "FIRE", "MEDICAL", "SECURITY", "EARTHQUAKE", "GAS_LEAK", "FLOOD", "OTHER");
    private static final Set<String> SEVERITIES = Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL");
    private static final Map<String, Map<String, Integer>> BUILDING_GRAPH = buildGraph();

    public EmergencyGuidance buildGuidance(EmergencyGuidanceRequest request) {
        return buildGuidance(request, Set.of());
    }

    public EmergencyGuidance buildGuidance(EmergencyGuidanceRequest request, Set<String> blockedLocations) {
        String emergencyType = normalizeChoice(request.getEmergencyType(), EMERGENCY_TYPES, "OTHER");
        String severity = normalizeChoice(request.getSeverity(), SEVERITIES, "MEDIUM");
        String audience = normalizeAudience(request.getAudience());
        String location = normalizeLocation(request.getLocation());

        EmergencyGuidance.EvacuationRoute route =
                !location.isBlank()
                        ? buildShortestExitRoute(location, blockedLocations)
                        : null;
        List<String> instructions = buildInstructions(emergencyType, severity, audience, location);
        String priority = isHighSeverity(severity) ? "Immediate action" : "Follow protocol";
        String message = route == null
                ? "Follow campus emergency personnel and use only routes confirmed safe."
                : "This shortest route uses the static floor plan and does not account for blocked paths or hazard locations. Use it only if clear, and follow responder directions otherwise.";

        return new EmergencyGuidance(
                emergencyType,
                severity,
                audience,
                location,
                instructions,
                pickupGuidanceFor(audience),
                priority,
                message,
                route);
    }

    private List<String> buildInstructions(String emergencyType, String severity, String audience, String location) {
        List<String> instructions = new ArrayList<>();
        instructions.add(switch (emergencyType) {
            case "FIRE" -> "Move away from fire and smoke. Use stairs, never elevators.";
            case "MEDICAL" -> "Call campus emergency services. Keep access clear for responders.";
            case "SECURITY" -> "Move away from the threat. Shelter securely if leaving brings you closer.";
            case "EARTHQUAKE" -> "Drop, cover, and hold during shaking. Use stairs after it stops.";
            case "GAS_LEAK" -> "Leave without switches or sparks. Warn others from a safe distance.";
            case "FLOOD" -> "Move to high ground. Avoid floodwater, electrical equipment, and low routes.";
            default -> "Avoid the affected area and follow campus emergency personnel.";
        });

        switch (audience) {
            case "STUDENT" -> {
                instructions.add("Stay with your class at the assembly point until staff release you.");
                if (!location.isBlank()) {
                    instructions.add("Tell staff or responders you are leaving " + location + ".");
                }
            }
            case "FACULTY" -> {
                instructions.add("Lead your group to the assembly point. Report attendance and missing or injured people.");
                instructions.add("Keep students together; release them only through verified pickup.");
            }
            case "GUARD" -> {
                instructions.add("Keep emergency access lanes clear. Guide people away and coordinate with responders.");
                instructions.add("Secure the perimeter and verify authorized pickup.");
            }
            default -> {
                instructions.add("Go to the assembly point and wait for the safety lead's all-clear.");
                instructions.add("Stay outside the incident perimeter; leave only with an authorized pickup.");
            }
        }

        if (isHighSeverity(severity)) {
            instructions.add("Act now. Follow responders over this modeled guidance.");
        } else {
            instructions.add("Watch official updates. Do not approach the incident.");
        }
        return instructions;
    }

    private EmergencyGuidance.EvacuationRoute buildShortestExitRoute(String location, Set<String> blockedLocations) {
        String source = findRoom(location);
        if (source == null) {
            return null;
        }

        Map<String, Map<String, Integer>> safeGraph = new LinkedHashMap<>();
        BUILDING_GRAPH.forEach((room, neighbors) -> {
            if (!blockedLocations.contains(room) || room.equals(source)) {
                Map<String, Integer> safeNeighbors = new LinkedHashMap<>();
                neighbors.forEach((neighbor, distance) -> {
                    if (!blockedLocations.contains(neighbor)) {
                        safeNeighbors.put(neighbor, distance);
                    }
                });
                safeGraph.put(room, Map.copyOf(safeNeighbors));
            }
        });
        DijkstraAlgorithm.Route route = DijkstraAlgorithm.shortestRouteToAny(safeGraph, source, EXITS);
        if (route == null) {
            return null;
        }
        String exit = route.path().get(route.path().size() - 1);
        return new EmergencyGuidance.EvacuationRoute(route.path(), route.distance(), exit);
    }

    private String findRoom(String location) {
        return BUILDING_GRAPH.keySet().stream()
                .filter(room -> !EXITS.contains(room))
                .filter(room -> room.equalsIgnoreCase(location))
                .findFirst()
                .orElse(null);
    }

    private String pickupGuidanceFor(String audience) {
        return switch (audience) {
            case "STUDENT" -> "Stay with your class at the assembly point. Do not leave campus or arrange pickup until staff authorize release.";
            case "FACULTY" -> "Supervise your group at the assembly point, report attendance to responders, and use the verified student release process.";
            case "GUARD" -> "Keep responder access clear and conduct pickup only through the verified release list, outside the incident perimeter.";
            default -> "Check in with the safety lead at the assembly point and wait for an authorized all-clear before arranging pickup.";
        };
    }

    private String normalizeAudience(String audience) {
        return switch (normalize(audience)) {
            case "FACULTY", "TEACHER" -> "FACULTY";
            case "GUARD", "SECURITY", "ADMIN" -> "GUARD";
            case "VISITOR", "CONTRACTOR", "OTHER", "OTHERS" -> "VISITOR";
            default -> "STUDENT";
        };
    }

    private String normalizeChoice(String value, Set<String> allowed, String fallback) {
        String normalized = normalize(value);
        if (normalized.isBlank()) {
            return fallback;
        }
        return allowed.contains(normalized) ? normalized : "OTHER";
    }

    private boolean isHighSeverity(String severity) {
        return severity.equals("HIGH") || severity.equals("CRITICAL");
    }

    private String normalizeLocation(String location) {
        return location == null ? "" : location.trim();
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }

    private static Map<String, Map<String, Integer>> buildGraph() {
        Map<String, Map<String, Integer>> directedGraph = new LinkedHashMap<>();
        directedGraph.put("Office", Map.of("Reading Room", 5, "North Exit", 7, "Main Gate", 12));
        directedGraph.put("Reading Room", Map.of("Office", 5, "WC 1", 4, "Classroom 1", 6));
        directedGraph.put("WC 1", Map.of("Reading Room", 4, "WC 2", 2, "North Exit", 6));
        directedGraph.put("WC 2", Map.of("WC 1", 2, "Staff Room", 3, "North Exit", 5));
        directedGraph.put("Staff Room", Map.of("WC 2", 3, "Multimedia Room 1", 6, "Main Gate", 9));
        directedGraph.put("Multimedia Room 1", Map.of("Staff Room", 6, "Multimedia Room 2", 4, "North Exit", 8, "Main Gate", 10));
        directedGraph.put("Multimedia Room 2", Map.of("Multimedia Room 1", 4, "Art Room", 6, "South Exit", 7));
        directedGraph.put("Art Room", Map.of("Multimedia Room 2", 6, "Music Room", 3, "South Exit", 5));
        directedGraph.put("Music Room", Map.of("Art Room", 3, "PC Room", 4, "South Exit", 6));
        directedGraph.put("PC Room", Map.of("Music Room", 4, "Classroom 5", 5, "South Exit", 4));
        directedGraph.put("Classroom 1", Map.of("Reading Room", 6, "Classroom 2", 4, "North Exit", 11));
        directedGraph.put("Classroom 2", Map.of("Classroom 1", 4, "Classroom 3", 4, "Main Gate", 9));
        directedGraph.put("Classroom 3", Map.of("Classroom 2", 4, "Classroom 4", 4, "Main Gate", 8));
        directedGraph.put("Classroom 4", Map.of("Classroom 3", 4, "Classroom 5", 5, "Main Gate", 7));
        directedGraph.put("Classroom 5", Map.of("Classroom 4", 5, "Classroom 6", 4, "PC Room", 5, "South Exit", 7));
        directedGraph.put("Classroom 6", Map.of("Classroom 5", 4, "Classroom 7", 3, "Main Gate", 6));
        directedGraph.put("Classroom 7", Map.of("Classroom 6", 3, "Classroom 8", 4, "South Exit", 5));
        directedGraph.put("Classroom 8", Map.of("Classroom 7", 4, "Classroom 9", 4, "South Exit", 4));
        directedGraph.put("Classroom 9", Map.of("Classroom 8", 4, "Classroom 10", 3, "South Exit", 5));
        directedGraph.put("Classroom 10", Map.of("Classroom 9", 3, "South Exit", 4));
        directedGraph.put("North Exit", Map.of("Office", 7, "WC 1", 6, "Multimedia Room 1", 8, "Classroom 1", 11));
        directedGraph.put("Main Gate", Map.of("Office", 12, "Staff Room", 9, "Classroom 4", 7, "Classroom 6", 6, "Classroom 2", 9));
        directedGraph.put("South Exit", Map.of("Multimedia Room 2", 7, "Art Room", 5, "PC Room", 4, "Classroom 5", 7, "Classroom 10", 4));

        Map<String, Map<String, Integer>> graph = new LinkedHashMap<>();
        directedGraph.keySet().forEach(node -> graph.put(node, new LinkedHashMap<>()));
        directedGraph.forEach((node, neighbors) -> neighbors.forEach((neighbor, distance) -> {
            graph.get(node).put(neighbor, distance);
            graph.get(neighbor).put(node, distance);
        }));
        graph.replaceAll((node, neighbors) -> Map.copyOf(neighbors));
        return Map.copyOf(graph);
    }
}
