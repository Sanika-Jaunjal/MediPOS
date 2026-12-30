package com.medipos.backend.repository;

import com.medipos.backend.model.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    List<Invoice> findAllByOrderByDateDesc();
    List<Invoice> findByPharmacyIdOrderByDateDesc(Long pharmacyId);
    long countByPharmacyId(Long pharmacyId);
    List<Invoice> findByPharmacyIdIsNull();
}
