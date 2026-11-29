package com.emergency.system.repository;

import com.emergency.system.entity.EmergencyEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmergencyEventRepository extends JpaRepository<EmergencyEvent, Long> {
    List<EmergencyEvent> findByEmergencyIdOrderByCreatedAtAsc(Long emergencyId);
}
