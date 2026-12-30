package com.medipos.backend.repository;

import com.medipos.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    List<User> findByPharmacyIdIsNullAndRoleNot(String role);
}
