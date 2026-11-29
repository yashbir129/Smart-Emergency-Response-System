package com.emergency.system.controller;

import com.emergency.system.dto.*;
import com.emergency.system.entity.User;
import com.emergency.system.repository.UserRepository;
import com.emergency.system.service.EmergencyGuidanceService;
import com.emergency.system.service.EmergencyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api")
public class EmergencyController {

    private final EmergencyService emergencyService;
    private final EmergencyGuidanceService emergencyGuidanceService;
    private final UserRepository userRepository;

    public EmergencyController(
            EmergencyService emergencyService,
            EmergencyGuidanceService emergencyGuidanceService,
            UserRepository userRepository) {
        this.emergencyService = emergencyService;
        this.emergencyGuidanceService = emergencyGuidanceService;
        this.userRepository = userRepository;
    }

    @GetMapping("/emergencies")
    public List<EmergencyResponse> getAllEmergencies(@AuthenticationPrincipal UserDetails principal) {
        return emergencyService.getAllEmergencies(currentUser(principal));
    }

    @PostMapping("/emergencies")
    @ResponseStatus(HttpStatus.CREATED)
    public EmergencyResponse reportEmergency(
            @Valid @RequestBody EmergencyReportRequest request,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.reportEmergency(request, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/verify")
    public EmergencyResponse verify(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.verify(id, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/false-alarm")
    public EmergencyResponse markFalseAlarm(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.markFalseAlarm(id, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/resolution-request")
    public EmergencyResponse requestResolution(
            @PathVariable Long id,
            @Valid @RequestBody ResolutionRequest request,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.requestResolution(id, request, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/resolve")
    public EmergencyResponse approveResolution(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.approveResolution(id, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/close")
    public EmergencyResponse closeAsResolved(
            @PathVariable Long id,
            @Valid @RequestBody ResolutionRequest request,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.closeAsResolved(id, request, currentUser(principal));
    }

    @PostMapping("/emergencies/{id}/reject-resolution")
    public EmergencyResponse rejectResolution(
            @PathVariable Long id,
            @Valid @RequestBody ResolutionRequest request,
            @AuthenticationPrincipal UserDetails principal) {
        return emergencyService.rejectResolution(id, request, currentUser(principal));
    }

    @PostMapping("/emergencies/guidance")
    public EmergencyGuidance getGuidance(@Valid @RequestBody EmergencyGuidanceRequest request) {
        return emergencyGuidanceService.buildGuidance(request);
    }

    private User currentUser(UserDetails principal) {
        return userRepository.findByEmail(principal.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account no longer exists."));
    }
}
