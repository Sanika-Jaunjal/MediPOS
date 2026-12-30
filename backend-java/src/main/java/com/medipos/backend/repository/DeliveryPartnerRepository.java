package com.medipos.backend.repository;

import com.medipos.backend.model.DeliveryPartner;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DeliveryPartnerRepository extends JpaRepository<DeliveryPartner, Long> {
    Optional<DeliveryPartner> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<DeliveryPartner> findByActiveTrueAndOnlineAvailableTrueAndBusyFalse();
    List<DeliveryPartner> findByActiveTrue();
}
