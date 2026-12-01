package com.emergency.system.algorithm;

import java.util.*;

public class DijkstraAlgorithm {

    public static Map<String, Integer> shortestPath(Map<String, Map<String, Integer>> graph, String start) {
        Map<String, Integer> distances = new HashMap<>();
        PriorityQueue<NodeDistance> queue = new PriorityQueue<>(Comparator.comparingInt(nd -> nd.distance));

        for (String node : graph.keySet()) {
            distances.put(node, Integer.MAX_VALUE);
        }
        distances.put(start, 0);
        queue.add(new NodeDistance(start, 0));

        while (!queue.isEmpty()) {
            NodeDistance current = queue.poll();
            if (current.distance > distances.getOrDefault(current.node, Integer.MAX_VALUE)) {
                continue;
            }

            for (Map.Entry<String, Integer> entry : graph.getOrDefault(current.node, Collections.emptyMap()).entrySet()) {
                String neighbor = entry.getKey();
                int weight = entry.getValue();
                int newDistance = current.distance + weight;

                if (newDistance < distances.getOrDefault(neighbor, Integer.MAX_VALUE)) {
                    distances.put(neighbor, newDistance);
                    queue.add(new NodeDistance(neighbor, newDistance));
                }
            }
        }

        return distances;
    }

    public static List<String> shortestRoute(Map<String, Map<String, Integer>> graph, String start, String destination) {
        Map<String, String> previous = new HashMap<>();
        Map<String, Integer> distances = new HashMap<>();
        PriorityQueue<NodeDistance> queue = new PriorityQueue<>(Comparator.comparingInt(nd -> nd.distance));

        for (String node : graph.keySet()) {
            distances.put(node, Integer.MAX_VALUE);
        }
        distances.put(start, 0);
        queue.add(new NodeDistance(start, 0));

        while (!queue.isEmpty()) {
            NodeDistance current = queue.poll();
            if (current.distance > distances.getOrDefault(current.node, Integer.MAX_VALUE)) {
                continue;
            }

            if (current.node.equals(destination)) {
                break;
            }

            for (Map.Entry<String, Integer> entry : graph.getOrDefault(current.node, Collections.emptyMap()).entrySet()) {
                String neighbor = entry.getKey();
                int weight = entry.getValue();
                int total = current.distance + weight;

                if (total < distances.getOrDefault(neighbor, Integer.MAX_VALUE)) {
                    distances.put(neighbor, total);
                    previous.put(neighbor, current.node);
                    queue.add(new NodeDistance(neighbor, total));
                }
            }
        }

        if (distances.getOrDefault(destination, Integer.MAX_VALUE) == Integer.MAX_VALUE) {
            return List.of();
        }

        List<String> route = new ArrayList<>();
        String current = destination;
        while (current != null && !current.equals(start)) {
            route.add(current);
            current = previous.get(current);
        }
        Collections.reverse(route);

        return route;
    }

    public static Route shortestRouteToAny(
            Map<String, Map<String, Integer>> graph,
            String start,
            Set<String> destinations) {
        Map<String, Integer> distances = new HashMap<>();
        Map<String, String> previousNodes = new HashMap<>();
        PriorityQueue<NodeDistance> queue = new PriorityQueue<>(Comparator.comparingInt(nd -> nd.distance));

        distances.put(start, 0);
        queue.add(new NodeDistance(start, 0));

        while (!queue.isEmpty()) {
            NodeDistance current = queue.poll();
            if (current.distance > distances.getOrDefault(current.node, Integer.MAX_VALUE)) {
                continue;
            }
            if (destinations.contains(current.node)) {
                List<String> path = new ArrayList<>();
                String node = current.node;
                while (node != null) {
                    path.add(node);
                    node = previousNodes.get(node);
                }
                Collections.reverse(path);
                return new Route(path, current.distance);
            }

            for (Map.Entry<String, Integer> entry :
                    graph.getOrDefault(current.node, Collections.emptyMap()).entrySet()) {
                String neighbor = entry.getKey();
                int newDistance = current.distance + entry.getValue();
                if (newDistance < distances.getOrDefault(neighbor, Integer.MAX_VALUE)) {
                    distances.put(neighbor, newDistance);
                    previousNodes.put(neighbor, current.node);
                    queue.add(new NodeDistance(neighbor, newDistance));
                }
            }
        }

        return null;
    }

    public record Route(List<String> path, int distance) {
    }

    private static class NodeDistance {
        private final String node;
        private final int distance;

        NodeDistance(String node, int distance) {
            this.node = node;
            this.distance = distance;
        }
    }
}
