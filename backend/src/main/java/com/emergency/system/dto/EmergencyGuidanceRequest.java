package com.emergency.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class EmergencyGuidanceRequest {
    @NotBlank
    @Pattern(regexp = "(?i)FIRE|MEDICAL|SECURITY|EARTHQUAKE|GAS_LEAK|FLOOD|OTHER")
    private String emergencyType;
    @NotBlank
    @Pattern(regexp = "(?i)LOW|MEDIUM|HIGH|CRITICAL")
    private String severity;
    @NotBlank
    @Pattern(regexp = "(?i)STUDENT|FACULTY|TEACHER|GUARD|SECURITY|ADMIN|VISITOR|CONTRACTOR|OTHER|OTHERS")
    private String audience;
    private String building;
    private String location;

    public String getEmergencyType() {
        return emergencyType;
    }

    public void setEmergencyType(String emergencyType) {
        this.emergencyType = emergencyType;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getAudience() {
        return audience;
    }

    public void setAudience(String audience) {
        this.audience = audience;
    }

    public String getBuilding() {
        return building;
    }

    public void setBuilding(String building) {
        this.building = building;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }
}
