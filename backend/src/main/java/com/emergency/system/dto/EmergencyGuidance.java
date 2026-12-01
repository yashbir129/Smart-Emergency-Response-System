package com.emergency.system.dto;

import java.util.List;

public record EmergencyGuidance(
        String emergencyType,
        String severity,
        String audience,
        String location,
        List<String> instructions,
        String pickupGuidance,
        String priority,
        String message,
        EvacuationRoute evacuationRoute) {

    public record EvacuationRoute(
            List<String> steps,
            int distanceMeters,
            String exit) {
    }
}
