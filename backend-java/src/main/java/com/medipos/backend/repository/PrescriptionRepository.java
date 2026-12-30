package com.medipos.backend.repository;

import com.medipos.backend.model.Prescription;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByCustomerIdOrderByUploadedAtDesc(Long customerId);
    Optional<Prescription> findByIdAndCustomerId(Long id, Long customerId);
    Page<Prescription> findByPharmacyIdOrderByUploadedAtDesc(Long pharmacyId, Pageable pageable);
}
