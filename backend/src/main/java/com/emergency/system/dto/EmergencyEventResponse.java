package com.emergency.system.dto;

import java.time.Instant;

public record EmergencyEventResponse(
        String status,
        Long actorId,
        String actorRole,
        String message,
        Instant createdAt) {
}
