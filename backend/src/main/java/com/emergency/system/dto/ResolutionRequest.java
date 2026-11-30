package com.emergency.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResolutionRequest(@NotBlank @Size(max = 1000) String note) {
}
