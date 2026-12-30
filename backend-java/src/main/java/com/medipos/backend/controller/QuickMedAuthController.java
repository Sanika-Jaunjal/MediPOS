package com.medipos.backend.controller;

import com.medipos.backend.dto.*;
import com.medipos.backend.exception.DuplicateResourceException;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.Customer;
import com.medipos.backend.model.CustomerAddress;
import com.medipos.backend.repository.CustomerAddressRepository;
import com.medipos.backend.repository.CustomerRepository;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.TenantContext;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/quickmed")
public class QuickMedAuthController {

    private final CustomerRepository customerRepository;
    private final CustomerAddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TenantContext tenantContext;

    public QuickMedAuthController(
            CustomerRepository customerRepository,
            CustomerAddressRepository addressRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            TenantContext tenantContext) {
        this.customerRepository = customerRepository;
        this.addressRepository = addressRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tenantContext = tenantContext;
    }

    @PostMapping("/auth/register")
    @Transactional
    public ResponseEntity<ApiResponse<CustomerAuthResponse>> register(
            @Valid @RequestBody CustomerRegisterRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (customerRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }
        Customer c = new Customer();
        c.setFullName(req.getFullName().trim());
        c.setEmail(email);
        c.setPhone(req.getPhone() != null && !req.getPhone().isBlank() ? req.getPhone().trim() : null);
        c.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        c.setActive(true);
        Customer saved = customerRepository.save(c);
        String token = jwtService.generateCustomerToken(saved);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Account created successfully",
                        new CustomerAuthResponse(saved.getId(), saved.getFullName(), saved.getEmail(), saved.getPhone(), token)));
    }

    @PostMapping("/auth/login")
    public ResponseEntity<ApiResponse<CustomerAuthResponse>> login(
            @Valid @RequestBody CustomerLoginRequest req) {
        Customer c = customerRepository.findByEmailIgnoreCase(req.getEmail().trim()).orElse(null);
        if (c == null || !c.isActive() || !passwordEncoder.matches(req.getPassword(), c.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.fail("Invalid email or password", null));
        }
        String token = jwtService.generateCustomerToken(c);
        return ResponseEntity.ok(ApiResponse.ok("Login successful",
                new CustomerAuthResponse(c.getId(), c.getFullName(), c.getEmail(), c.getPhone(), token)));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getProfile() {
        Long customerId = tenantContext.requireCustomerId();
        Customer c = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        return ResponseEntity.ok(ApiResponse.ok("Customer profile fetched", toProfileMap(c)));
    }

    @PutMapping("/auth/me")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateProfile(
            @Valid @RequestBody CustomerProfileUpdateRequest req) {
        Long customerId = tenantContext.requireCustomerId();
        Customer c = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        c.setFullName(req.getFullName().trim());
        c.setPhone(req.getPhone() != null && !req.getPhone().isBlank() ? req.getPhone().trim() : null);
        Customer saved = customerRepository.save(c);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated", toProfileMap(saved)));
    }

    @GetMapping("/addresses")
    public ResponseEntity<ApiResponse<List<CustomerAddress>>> listAddresses() {
        Long customerId = tenantContext.requireCustomerId();
        return ResponseEntity.ok(ApiResponse.ok("Addresses fetched",
                addressRepository.findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId)));
    }

    @PostMapping("/addresses")
    @Transactional
    public ResponseEntity<ApiResponse<CustomerAddress>> addAddress(
            @Valid @RequestBody CustomerAddressRequest req) {
        Long customerId = tenantContext.requireCustomerId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        List<CustomerAddress> existing = addressRepository.findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId);
        boolean shouldBeDefault = Boolean.TRUE.equals(req.getIsDefault()) || existing.isEmpty();
        if (shouldBeDefault) {
            existing.forEach(a -> a.setDefault(false));
            addressRepository.saveAll(existing);
        }

        CustomerAddress addr = new CustomerAddress();
        addr.setCustomer(customer);
        applyAddressRequest(req, addr);
        addr.setDefault(shouldBeDefault);
        CustomerAddress saved = addressRepository.save(addr);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Address saved", saved));
    }

    @PutMapping("/addresses/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<CustomerAddress>> updateAddress(
            @PathVariable Long id,
            @Valid @RequestBody CustomerAddressRequest req) {
        Long customerId = tenantContext.requireCustomerId();
        CustomerAddress addr = addressRepository.findByIdAndCustomerId(id, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));

        if (Boolean.TRUE.equals(req.getIsDefault())) {
            List<CustomerAddress> all = addressRepository.findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId);
            all.forEach(a -> a.setDefault(a.getId().equals(id)));
            addressRepository.saveAll(all);
        }
        applyAddressRequest(req, addr);
        return ResponseEntity.ok(ApiResponse.ok("Address updated", addressRepository.save(addr)));
    }

    @PatchMapping("/addresses/{id}/default")
    @Transactional
    public ResponseEntity<ApiResponse<CustomerAddress>> setDefaultAddress(@PathVariable Long id) {
        Long customerId = tenantContext.requireCustomerId();
        List<CustomerAddress> all = addressRepository.findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(customerId);
        CustomerAddress target = all.stream().filter(a -> a.getId().equals(id)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        all.forEach(a -> a.setDefault(a.getId().equals(id)));
        addressRepository.saveAll(all);
        return ResponseEntity.ok(ApiResponse.ok("Default address updated", target));
    }

    @DeleteMapping("/addresses/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteAddress(@PathVariable Long id) {
        Long customerId = tenantContext.requireCustomerId();
        CustomerAddress addr = addressRepository.findByIdAndCustomerId(id, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        addressRepository.delete(addr);
        return ResponseEntity.ok(ApiResponse.ok("Address deleted", null));
    }

    private void applyAddressRequest(CustomerAddressRequest req, CustomerAddress addr) {
        addr.setLabel(req.getLabel() != null && !req.getLabel().isBlank() ? req.getLabel().trim() : "Home");
        addr.setRecipientName(req.getRecipientName().trim());
        addr.setPhone(req.getPhone().trim());
        addr.setAddressLine1(req.getAddressLine1().trim());
        addr.setAddressLine2(req.getAddressLine2() != null && !req.getAddressLine2().isBlank() ? req.getAddressLine2().trim() : null);
        addr.setCity(req.getCity().trim());
        addr.setState(req.getState() != null && !req.getState().isBlank() ? req.getState().trim() : null);
        addr.setPostalCode(req.getPostalCode().trim());
        addr.setLatitude(req.getLatitude());
        addr.setLongitude(req.getLongitude());
    }

    private Map<String, Object> toProfileMap(Customer c) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", c.getId());
        map.put("fullName", c.getFullName());
        map.put("email", c.getEmail());
        map.put("phone", c.getPhone());
        map.put("role", "CUSTOMER");
        map.put("createdAt", c.getCreatedAt());
        return map;
    }
}
