package com.emergency.system.dto;

import java.time.Instant;
import java.util.List;

public record EmergencyResponse(
        Long id,
        String type,
        String description,
        String severity,
        String status,
        Double latitude,
        Double longitude,
        String building,
        String floor,
        String room,
        Long reportedBy,
        Instant createdAt,
        Instant verifiedAt,
        Instant resolutionRequestedAt,
        Instant resolvedAt,
        String resolutionNote,
        List<EmergencyEventResponse> history,
        EmergencyGuidance guidance) {
}
