package com.medipos.backend.repository;

import com.medipos.backend.model.UdharRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UdharRecordRepository extends JpaRepository<UdharRecord, Long> {
    List<UdharRecord> findAllByOrderByCreatedAtDesc();
    List<UdharRecord> findByPharmacyIdOrderByCreatedAtDesc(Long pharmacyId);
    List<UdharRecord> findByPharmacyIdIsNull();
}
