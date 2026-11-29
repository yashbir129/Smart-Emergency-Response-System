package com.emergency.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmergencyReportRequest(
        @NotBlank @Pattern(regexp = "(?i)FIRE|MEDICAL|SECURITY|EARTHQUAKE|GAS_LEAK|FLOOD|OTHER")
        String type,
        @NotBlank @Size(max = 1000) String description,
        @NotBlank @Pattern(regexp = "(?i)LOW|MEDIUM|HIGH|CRITICAL") String severity,
        @Size(max = 100) String building,
        @Size(max = 30) String floor,
        @NotBlank @Size(max = 100) String room,
        Double latitude,
        Double longitude) {
}
