package com.medipos.backend.repository;

import com.medipos.backend.model.DeliveryAssignment;
import com.medipos.backend.model.DeliveryAssignmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DeliveryAssignmentRepository extends JpaRepository<DeliveryAssignment, Long> {
    List<DeliveryAssignment> findByPartnerIdAndStatusInOrderByAssignedAtDesc(
            Long partnerId, Collection<DeliveryAssignmentStatus> statuses);
    Page<DeliveryAssignment> findByPartnerIdAndStatusInOrderByCompletedAtDesc(
            Long partnerId, Collection<DeliveryAssignmentStatus> statuses, Pageable pageable);
    List<DeliveryAssignment> findByOrderIdOrderByAssignedAtDesc(Long orderId);
    Optional<DeliveryAssignment> findFirstByOrderIdAndStatusIn(
            Long orderId, Collection<DeliveryAssignmentStatus> statuses);
    Optional<DeliveryAssignment> findByIdAndPartnerId(Long id, Long partnerId);
}
