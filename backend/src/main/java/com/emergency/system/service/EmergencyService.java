package com.emergency.system.service;

import com.emergency.system.dto.*;
import com.emergency.system.entity.Emergency;
import com.emergency.system.entity.EmergencyEvent;
import com.emergency.system.entity.User;
import com.emergency.system.repository.EmergencyEventRepository;
import com.emergency.system.repository.EmergencyRepository;
import com.emergency.system.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class EmergencyService {
    private static final String REPORTED = "REPORTED";
    private static final String ACTIVE = "ACTIVE";
    private static final String RESOLUTION_REQUESTED = "RESOLUTION_REQUESTED";
    private static final String RESOLVED = "RESOLVED";
    private static final String FALSE_ALARM = "FALSE_ALARM";

    private final EmergencyRepository emergencyRepository;
    private final EmergencyEventRepository eventRepository;
    private final UserRepository userRepository;
    private final EmergencyGuidanceService guidanceService;

    public EmergencyService(
            EmergencyRepository emergencyRepository,
            EmergencyEventRepository eventRepository,
            UserRepository userRepository,
            EmergencyGuidanceService guidanceService) {
        this.emergencyRepository = emergencyRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.guidanceService = guidanceService;
    }

    @Transactional(readOnly = true)
    public List<EmergencyResponse> getAllEmergencies(User actor) {
        boolean canReviewAll = hasRole(actor, "SECURITY", "ADMIN");
        return emergencyRepository.findAll().stream()
                .filter(emergency -> canReviewAll
                        || isActive(emergency.getStatus())
                        || actor.getId().equals(emergency.getReportedBy()))
                .sorted(Comparator.comparing(Emergency::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(emergency -> toResponse(emergency, actor.getRole()))
                .toList();
    }

    @Transactional
    public EmergencyResponse reportEmergency(EmergencyReportRequest request, User actor) {
        Emergency emergency = new Emergency();
        emergency.setType(normalize(request.type()));
        emergency.setDescription(request.description().trim());
        emergency.setSeverity(normalize(request.severity()));
        emergency.setStatus(REPORTED);
        emergency.setBuilding(clean(request.building()));
        emergency.setFloor(clean(request.floor()));
        emergency.setRoom(request.room().trim());
        emergency.setLatitude(request.latitude());
        emergency.setLongitude(request.longitude());
        emergency.setReportedBy(actor.getId());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Emergency reported and sent to campus security for verification.");
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse verify(Long id, User actor) {
        Emergency emergency = findEmergency(id);
        requireStatus(emergency, REPORTED, "Only a newly reported emergency can be verified.");
        emergency.setStatus(ACTIVE);
        emergency.setVerifiedBy(actor.getId());
        emergency.setVerifiedAt(Instant.now());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security verified the report. Role-specific in-app alerts are now active.");
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse markFalseAlarm(Long id, User actor) {
        Emergency emergency = findEmergency(id);
        if (!Set.of(REPORTED, ACTIVE, RESOLUTION_REQUESTED).contains(emergency.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only an open emergency can be marked as a false alarm.");
        }
        emergency.setStatus(FALSE_ALARM);
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security reviewed the report and marked it as a false alarm.");
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse requestResolution(Long id, ResolutionRequest request, User actor) {
        Emergency emergency = findEmergency(id);
        requireStatus(emergency, ACTIVE, "Only an active emergency can be submitted for resolution.");
        emergency.setStatus(RESOLUTION_REQUESTED);
        emergency.setResolutionRequestedAt(Instant.now());
        emergency.setResolutionNote(request.note().trim());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security submitted a resolution request for verification: " + request.note().trim());
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse approveResolution(Long id, User actor) {
        Emergency emergency = findEmergency(id);
        requireStatus(emergency, RESOLUTION_REQUESTED,
                "A resolution request must be submitted before security can close an emergency.");
        emergency.setStatus(RESOLVED);
        emergency.setResolvedAt(Instant.now());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security verified the resolution. The active alert has been cleared.");
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse closeAsResolved(Long id, ResolutionRequest request, User actor) {
        Emergency emergency = findEmergency(id);
        if (!ACTIVE.equals(emergency.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only an active emergency can be closed as resolved.");
        }
        String note = request.note().trim();
        emergency.setStatus(RESOLVED);
        emergency.setResolutionNote(note);
        emergency.setResolvedAt(Instant.now());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security closed the emergency as resolved: " + note);
        return toResponse(saved, actor.getRole());
    }

    @Transactional
    public EmergencyResponse rejectResolution(Long id, ResolutionRequest request, User actor) {
        Emergency emergency = findEmergency(id);
        requireStatus(emergency, RESOLUTION_REQUESTED, "There is no pending resolution request to reject.");
        emergency.setStatus(ACTIVE);
        emergency.setResolutionNote(request.note().trim());
        Emergency saved = emergencyRepository.save(emergency);
        addEvent(saved, actor, "Security rejected the resolution request and kept the alert active: "
                + request.note().trim());
        return toResponse(saved, actor.getRole());
    }

    private Emergency findEmergency(Long id) {
        return emergencyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency not found."));
    }

    private void requireStatus(Emergency emergency, String expected, String message) {
        if (!expected.equals(emergency.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, message);
        }
    }

    private void addEvent(Emergency emergency, User actor, String message) {
        eventRepository.save(new EmergencyEvent(
                emergency.getId(), emergency.getStatus(), actor.getId(), actor.getRole(), message));
    }

    private EmergencyResponse toResponse(Emergency emergency, String role) {
        EmergencyGuidanceRequest request = new EmergencyGuidanceRequest();
        request.setEmergencyType(emergency.getType());
        request.setSeverity(emergency.getSeverity());
        request.setAudience(audienceFor(role));
        request.setBuilding(emergency.getBuilding());
        request.setLocation(emergency.getRoom());

        Set<String> otherActiveLocations = emergencyRepository.findAll().stream()
                .filter(other -> !other.getId().equals(emergency.getId()))
                .filter(other -> isActive(other.getStatus()))
                .map(Emergency::getRoom)
                .filter(room -> room != null && !room.isBlank())
                .collect(java.util.stream.Collectors.toUnmodifiableSet());
        List<EmergencyEventResponse> history = eventRepository
                .findByEmergencyIdOrderByCreatedAtAsc(emergency.getId()).stream()
                .map(event -> new EmergencyEventResponse(
                        event.getStatus(), event.getActorId(), event.getActorRole(),
                        event.getMessage(), event.getCreatedAt()))
                .toList();

        return new EmergencyResponse(
                emergency.getId(),
                emergency.getType(),
                emergency.getDescription(),
                emergency.getSeverity(),
                emergency.getStatus(),
                emergency.getLatitude(),
                emergency.getLongitude(),
                emergency.getBuilding(),
                emergency.getFloor(),
                emergency.getRoom(),
                emergency.getReportedBy(),
                emergency.getCreatedAt(),
                emergency.getVerifiedAt(),
                emergency.getResolutionRequestedAt(),
                emergency.getResolvedAt(),
                emergency.getResolutionNote(),
                history,
                guidanceService.buildGuidance(request, otherActiveLocations));
    }

    private String audienceFor(String role) {
        return switch (role.toUpperCase(Locale.ROOT)) {
            case "FACULTY" -> "FACULTY";
            case "GUARD", "SECURITY", "ADMIN" -> "GUARD";
            default -> "STUDENT";
        };
    }

    private boolean hasRole(User user, String... roles) {
        for (String role : roles) {
            if (role.equalsIgnoreCase(user.getRole())) {
                return true;
            }
        }
        return false;
    }

    private boolean isActive(String status) {
        return ACTIVE.equals(status) || RESOLUTION_REQUESTED.equals(status);
    }

    private String normalize(String value) {
        return value.trim().toUpperCase(Locale.ROOT);
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
