package com.medipos.backend.service;

import com.medipos.backend.dto.*;
import com.medipos.backend.exception.DuplicateResourceException;
import com.medipos.backend.exception.ForbiddenException;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.TenantContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class DeliveryService {

    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final double MAX_PARTNER_RADIUS_KM = 10.0;
    private static final long MIN_LOCATION_UPDATE_INTERVAL_SEC = 5;
    private static final Set<DeliveryAssignmentStatus> ACTIVE_STATUSES = Set.of(
            DeliveryAssignmentStatus.OFFERED,
            DeliveryAssignmentStatus.ACCEPTED,
            DeliveryAssignmentStatus.PICKED_UP,
            DeliveryAssignmentStatus.OUT_FOR_DELIVERY
    );
    private static final Set<OrderStatus> PARTNER_VISIBLE_LOCATION_STATES = Set.of(
            OrderStatus.ASSIGNED_FOR_DELIVERY,
            OrderStatus.PICKED_UP,
            OrderStatus.OUT_FOR_DELIVERY
    );

    private final SecureRandom secureRandom = new SecureRandom();
    private final DeliveryPartnerRepository partnerRepository;
    private final DeliveryAssignmentRepository assignmentRepository;
    private final CustomerOrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final RoutingService routingService;
    private final OrderEventPublisher eventPublisher;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TenantContext tenantContext;

    public DeliveryService(
            DeliveryPartnerRepository partnerRepository,
            DeliveryAssignmentRepository assignmentRepository,
            CustomerOrderRepository orderRepository,
            OrderStatusHistoryRepository historyRepository,
            RoutingService routingService,
            OrderEventPublisher eventPublisher,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            TenantContext tenantContext) {
        this.partnerRepository = partnerRepository;
        this.assignmentRepository = assignmentRepository;
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.routingService = routingService;
        this.eventPublisher = eventPublisher;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tenantContext = tenantContext;
    }

    // ==================== AUTH & PROFILE ====================

    @Transactional
    public DeliveryPartnerResponse register(DeliveryPartnerRegisterRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (partnerRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A delivery partner account with this email already exists");
        }
        DeliveryPartner p = new DeliveryPartner();
        p.setFullName(req.getFullName().trim());
        p.setEmail(email);
        p.setPhone(req.getPhone().trim());
        p.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        p.setVehicleType(req.getVehicleType() != null && !req.getVehicleType().isBlank()
                ? req.getVehicleType().trim() : "Bike");
        p.setVehicleNumber(req.getVehicleNumber() != null && !req.getVehicleNumber().isBlank()
                ? req.getVehicleNumber().trim().toUpperCase() : null);
        p.setActive(true);
        p.setOnlineAvailable(false);
        p.setBusy(false);
        DeliveryPartner saved = partnerRepository.save(p);
        DeliveryPartnerResponse res = toPartnerResponse(saved);
        res.setToken(jwtService.generateDeliveryPartnerToken(saved));
        return res;
    }

    @Transactional(readOnly = true)
    public DeliveryPartnerResponse login(String email, String password) {
        DeliveryPartner p = partnerRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (p == null || !p.isActive() || !passwordEncoder.matches(password, p.getPasswordHash())) {
            throw new ForbiddenException("Invalid email or password");
        }
        DeliveryPartnerResponse res = toPartnerResponse(p);
        res.setToken(jwtService.generateDeliveryPartnerToken(p));
        return res;
    }

    @Transactional(readOnly = true)
    public DeliveryPartnerResponse getProfile(Long partnerId) {
        return toPartnerResponse(getPartner(partnerId));
    }

    @Transactional
    public DeliveryPartnerResponse setAvailability(Long partnerId, boolean online) {
        DeliveryPartner p = getPartner(partnerId);
        if (online && !p.isActive()) {
            throw new IllegalStateException("Partner account is deactivated");
        }
        p.setOnlineAvailable(online);
        return toPartnerResponse(partnerRepository.save(p));
    }

    @Transactional
    public DeliveryPartnerResponse updateLocation(Long partnerId, LocationUpdateRequest req) {
        DeliveryPartner p = getPartner(partnerId);
        LocalDateTime now = LocalDateTime.now();

        // Throttle excessive updates to preserve routing API & DB bandwidth
        if (p.getLocationUpdatedAt() != null
                && Duration.between(p.getLocationUpdatedAt(), now).getSeconds() < MIN_LOCATION_UPDATE_INTERVAL_SEC) {
            return toPartnerResponse(p);
        }
        p.setCurrentLatitude(req.getLatitude());
        p.setCurrentLongitude(req.getLongitude());
        p.setLocationUpdatedAt(now);
        DeliveryPartner saved = partnerRepository.save(p);

        // Broadcast partner coordinates ONLY for their active delivery orders
        List<DeliveryAssignment> active = assignmentRepository.findByPartnerIdAndStatusInOrderByAssignedAtDesc(
                partnerId,
                List.of(DeliveryAssignmentStatus.ACCEPTED, DeliveryAssignmentStatus.PICKED_UP, DeliveryAssignmentStatus.OUT_FOR_DELIVERY)
        );
        for (DeliveryAssignment da : active) {
            CustomerOrder order = da.getOrder();
            if (PARTNER_VISIBLE_LOCATION_STATES.contains(order.getStatus())) {
                Double destLat = da.getStatus() == DeliveryAssignmentStatus.ACCEPTED
                        ? order.getPharmacy().getLatitude() : order.getDeliveryLat();
                Double destLng = da.getStatus() == DeliveryAssignmentStatus.ACCEPTED
                        ? order.getPharmacy().getLongitude() : order.getDeliveryLng();
                RoutingService.RouteEstimate est = routingService.estimateRoute(
                        req.getLatitude(), req.getLongitude(), destLat, destLng);
                if (est != null) {
                    order.setRoadDistanceKm(est.roadDistanceKm());
                    order.setEstimatedDeliveryMinutes(est.estimatedDeliveryMinutes());
                    orderRepository.save(order);
                    eventPublisher.broadcastPartnerLocation(
                            order.getId(), req.getLatitude(), req.getLongitude(),
                            est.estimatedDeliveryMinutes(), est.roadDistanceKm());
                } else {
                    eventPublisher.broadcastPartnerLocation(
                            order.getId(), req.getLatitude(), req.getLongitude(),
                            order.getEstimatedDeliveryMinutes(), order.getRoadDistanceKm());
                }
            }
        }
        return toPartnerResponse(saved);
    }

    // ==================== ASSIGNMENT (ADMIN / AUTO) ====================

    @Transactional(readOnly = true)
    public List<DeliveryPartnerResponse> listEligiblePartnersForPharmacy(Long pharmacyId) {
        tenantContext.assertPharmacyAccess(pharmacyId);
        return partnerRepository.findByActiveTrue().stream()
                .map(this::toPartnerResponse)
                .toList();
    }

    @Transactional
    public DeliveryAssignmentResponse assignOrder(Long orderId, Long preferredPartnerId) {
        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        tenantContext.assertPharmacyAccess(order.getPharmacy().getId());

        // Rule: assign orders ONLY after pharmacy preparation is completed
        if (order.getStatus() != OrderStatus.READY_FOR_PICKUP) {
            throw new IllegalStateException(
                    "Delivery partner can only be assigned when order is READY_FOR_PICKUP (current: " + order.getStatus() + ")");
        }

        // Prevent duplicate active assignments
        Optional<DeliveryAssignment> existingActive = assignmentRepository.findFirstByOrderIdAndStatusIn(orderId, ACTIVE_STATUSES);
        if (existingActive.isPresent()) {
            return toAssignmentResponse(existingActive.get(), true);
        }

        DeliveryPartner selected;
        Double distToPickup = null;
        if (preferredPartnerId != null) {
            selected = getPartner(preferredPartnerId);
            if (!selected.isActive() || !selected.isOnlineAvailable() || selected.isBusy()) {
                throw new IllegalStateException("Selected delivery partner is currently offline or busy");
            }
            if (selected.getCurrentLatitude() != null && order.getPharmacy().getLatitude() != null) {
                distToPickup = RoutingService.haversineKm(
                        selected.getCurrentLatitude(), selected.getCurrentLongitude(),
                        order.getPharmacy().getLatitude(), order.getPharmacy().getLongitude());
            }
        } else {
            Set<Long> rejectedIds = new HashSet<>();
            for (DeliveryAssignment da : assignmentRepository.findByOrderIdOrderByAssignedAtDesc(orderId)) {
                if (da.getStatus() == DeliveryAssignmentStatus.REJECTED || da.getStatus() == DeliveryAssignmentStatus.FAILED) {
                    rejectedIds.add(da.getPartner().getId());
                }
            }
            List<DeliveryPartner> candidates = partnerRepository.findByActiveTrueAndOnlineAvailableTrueAndBusyFalse()
                    .stream()
                    .filter(p -> !rejectedIds.contains(p.getId()))
                    .toList();

            selected = pickNearestPartner(candidates, order.getPharmacy().getLatitude(), order.getPharmacy().getLongitude());
            if (selected == null) {
                throw new IllegalStateException("No online available delivery partners found nearby for assignment");
            }
            if (selected.getCurrentLatitude() != null && order.getPharmacy().getLatitude() != null) {
                distToPickup = RoutingService.haversineKm(
                        selected.getCurrentLatitude(), selected.getCurrentLongitude(),
                        order.getPharmacy().getLatitude(), order.getPharmacy().getLongitude());
            }
        }

        DeliveryAssignment assignment = new DeliveryAssignment();
        assignment.setOrder(order);
        assignment.setPartner(selected);
        assignment.setStatus(DeliveryAssignmentStatus.OFFERED);
        assignment.setDistanceToPickupKm(distToPickup);
        DeliveryAssignment saved = assignmentRepository.save(assignment);

        // Generate 6-digit OTP when assigned (shared strictly with the order's customer)
        if (order.getDeliveryOtp() == null || order.getDeliveryOtp().isBlank()) {
            order.setDeliveryOtp(String.format("%06d", secureRandom.nextInt(1_000_000)));
            order.setOtpAttempts(0);
        }
        order.setDeliveryPartnerId(selected.getId());
        order.setDeliveryAgentName(selected.getFullName());
        order.setDeliveryAgentPhone(selected.getPhone());
        order.setStatusNote("Delivery assignment offered to " + selected.getFullName());
        orderRepository.save(order);

        return toAssignmentResponse(saved, true);
    }

    // ==================== PARTNER WORKFLOW ====================

    @Transactional(readOnly = true)
    public List<DeliveryAssignmentResponse> listMyActiveAssignments(Long partnerId) {
        return assignmentRepository.findByPartnerIdAndStatusInOrderByAssignedAtDesc(partnerId, ACTIVE_STATUSES)
                .stream()
                .map(da -> toAssignmentResponse(da, da.getStatus() != DeliveryAssignmentStatus.OFFERED))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<DeliveryAssignmentResponse> listMyHistory(Long partnerId, int page, int size) {
        List<DeliveryAssignmentStatus> done = List.of(
                DeliveryAssignmentStatus.DELIVERED,
                DeliveryAssignmentStatus.REJECTED,
                DeliveryAssignmentStatus.CANCELLED,
                DeliveryAssignmentStatus.FAILED
        );
        Page<DeliveryAssignmentResponse> res = assignmentRepository
                .findByPartnerIdAndStatusInOrderByCompletedAtDesc(
                        partnerId, done, PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size))))
                .map(da -> toAssignmentResponse(da, false));
        return PageResponse.fromPage(res);
    }

    @Transactional
    public DeliveryAssignmentResponse acceptAssignment(Long partnerId, Long assignmentId) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (da.getStatus() != DeliveryAssignmentStatus.OFFERED) {
            throw new IllegalStateException("Assignment cannot be accepted from state: " + da.getStatus());
        }
        DeliveryPartner partner = da.getPartner();
        partner.setBusy(true);
        partnerRepository.save(partner);

        da.setStatus(DeliveryAssignmentStatus.ACCEPTED);
        da.setAcceptedAt(LocalDateTime.now());
        DeliveryAssignment saved = assignmentRepository.save(da);

        CustomerOrder order = da.getOrder();
        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.ASSIGNED_FOR_DELIVERY);
        order.setDeliveryPartnerId(partner.getId());
        order.setDeliveryAgentName(partner.getFullName());
        order.setDeliveryAgentPhone(partner.getPhone());
        order.setStatusNote("Delivery partner " + partner.getFullName() + " accepted the assignment");
        orderRepository.save(order);

        recordHistory(order, prev, OrderStatus.ASSIGNED_FOR_DELIVERY, partner.getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Delivery Partner Assigned",
                partner.getFullName() + " is heading to " + order.getPharmacy().getName() + " to pick up your order.");
        return toAssignmentResponse(saved, true);
    }

    @Transactional
    public DeliveryAssignmentResponse rejectAssignment(Long partnerId, Long assignmentId, String reason) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (da.getStatus() != DeliveryAssignmentStatus.OFFERED && da.getStatus() != DeliveryAssignmentStatus.ACCEPTED) {
            throw new IllegalStateException("Assignment cannot be rejected from state: " + da.getStatus());
        }
        String note = reason != null && !reason.isBlank() ? reason.trim() : "Rejected by delivery partner";
        da.setStatus(DeliveryAssignmentStatus.REJECTED);
        da.setReason(note);
        da.setCompletedAt(LocalDateTime.now());
        assignmentRepository.save(da);

        DeliveryPartner partner = da.getPartner();
        partner.setBusy(false);
        partner.setRejectedAssignments(partner.getRejectedAssignments() + 1);
        partnerRepository.save(partner);

        CustomerOrder order = da.getOrder();
        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setDeliveryPartnerId(null);
        order.setDeliveryAgentName(null);
        order.setDeliveryAgentPhone(null);
        order.setStatusNote("Partner rejected (" + note + ") — ready for reassignment");
        orderRepository.save(order);

        recordHistory(order, prev, OrderStatus.READY_FOR_PICKUP, partner.getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Reassigning Delivery Partner",
                "Finding another nearby delivery partner for order " + order.getOrderNumber() + ".");
        return toAssignmentResponse(da, false);
    }

    @Transactional
    public DeliveryAssignmentResponse markPickedUp(Long partnerId, Long assignmentId) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (da.getStatus() != DeliveryAssignmentStatus.ACCEPTED) {
            throw new IllegalStateException("Order must be ACCEPTED before marking picked up");
        }
        da.setStatus(DeliveryAssignmentStatus.PICKED_UP);
        da.setPickedUpAt(LocalDateTime.now());
        assignmentRepository.save(da);

        CustomerOrder order = da.getOrder();
        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.PICKED_UP);
        order.setStatusNote("Order picked up from " + order.getPharmacy().getName());
        orderRepository.save(order);

        recordHistory(order, prev, OrderStatus.PICKED_UP, da.getPartner().getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Order Picked Up",
                "Your medicines have been picked up from " + order.getPharmacy().getName() + ".");
        return toAssignmentResponse(da, true);
    }

    @Transactional
    public DeliveryAssignmentResponse markOutForDelivery(Long partnerId, Long assignmentId) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (da.getStatus() != DeliveryAssignmentStatus.PICKED_UP) {
            throw new IllegalStateException("Order must be PICKED_UP before marking out for delivery");
        }
        da.setStatus(DeliveryAssignmentStatus.OUT_FOR_DELIVERY);
        assignmentRepository.save(da);

        CustomerOrder order = da.getOrder();
        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.OUT_FOR_DELIVERY);
        order.setStatusNote("Out for delivery • share your 6-digit OTP on arrival");
        orderRepository.save(order);

        recordHistory(order, prev, OrderStatus.OUT_FOR_DELIVERY, da.getPartner().getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Out for Delivery",
                "Your order is on the way! Share your delivery OTP from the tracking page with " + da.getPartner().getFullName() + ".");
        return toAssignmentResponse(da, true);
    }

    @Transactional
    public DeliveryAssignmentResponse confirmDeliveryWithOtp(Long partnerId, Long assignmentId, String otp) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (da.getStatus() != DeliveryAssignmentStatus.OUT_FOR_DELIVERY && da.getStatus() != DeliveryAssignmentStatus.PICKED_UP) {
            throw new IllegalStateException("Order must be out for delivery before OTP confirmation");
        }

        CustomerOrder order = da.getOrder();
        if (order.getOtpAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new IllegalStateException("Maximum OTP attempts exceeded. Contact pharmacy support.");
        }
        if (otp == null || order.getDeliveryOtp() == null || !order.getDeliveryOtp().equals(otp.trim())) {
            order.setOtpAttempts(order.getOtpAttempts() + 1);
            orderRepository.save(order);
            throw new IllegalArgumentException("Invalid delivery OTP (" + (MAX_OTP_ATTEMPTS - order.getOtpAttempts()) + " attempts remaining)");
        }

        LocalDateTime now = LocalDateTime.now();
        da.setStatus(DeliveryAssignmentStatus.DELIVERED);
        da.setCompletedAt(now);
        assignmentRepository.save(da);

        DeliveryPartner partner = da.getPartner();
        partner.setBusy(false);
        int prevCompleted = partner.getCompletedDeliveries();
        double tripMinutes = da.getPickedUpAt() != null
                ? Math.max(1.0, Duration.between(da.getPickedUpAt(), now).toMinutes())
                : 20.0;
        double prevAvg = partner.getAvgDeliveryMinutes() != null ? partner.getAvgDeliveryMinutes() : 0.0;
        partner.setCompletedDeliveries(prevCompleted + 1);
        partner.setAvgDeliveryMinutes(Math.round(((prevAvg * prevCompleted) + tripMinutes) / (prevCompleted + 1) * 10.0) / 10.0);
        partnerRepository.save(partner);

        OrderStatus prevStatus = order.getStatus();
        order.setStatus(OrderStatus.DELIVERED);
        order.setDeliveredAt(now);
        order.setOtpVerifiedAt(now);
        if ("PENDING".equalsIgnoreCase(order.getPaymentStatus())) {
            order.setPaymentStatus("PAID");
        }
        order.setStatusNote("Delivered & verified with customer OTP");
        orderRepository.save(order);

        recordHistory(order, prevStatus, OrderStatus.DELIVERED, partner.getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Order Delivered",
                "Your order " + order.getOrderNumber() + " has been delivered and confirmed with OTP.");
        return toAssignmentResponse(da, false);
    }

    @Transactional
    public DeliveryAssignmentResponse markDeliveryFailed(Long partnerId, Long assignmentId, String reason) {
        DeliveryAssignment da = getOwnedAssignment(partnerId, assignmentId);
        if (!ACTIVE_STATUSES.contains(da.getStatus())) {
            throw new IllegalStateException("Assignment is already finalized");
        }
        String note = reason != null && !reason.isBlank() ? reason.trim() : "Customer unreachable";
        da.setStatus(DeliveryAssignmentStatus.FAILED);
        da.setReason(note);
        da.setCompletedAt(LocalDateTime.now());
        assignmentRepository.save(da);

        DeliveryPartner partner = da.getPartner();
        partner.setBusy(false);
        partner.setFailedDeliveries(partner.getFailedDeliveries() + 1);
        partnerRepository.save(partner);

        CustomerOrder order = da.getOrder();
        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.READY_FOR_PICKUP);
        order.setDeliveryPartnerId(null);
        order.setDeliveryAgentName(null);
        order.setDeliveryAgentPhone(null);
        order.setStatusNote("Delivery attempt failed (" + note + ") — returned for reassignment");
        orderRepository.save(order);

        recordHistory(order, prev, OrderStatus.READY_FOR_PICKUP, partner.getFullName(), order.getStatusNote());
        eventPublisher.notifyOrderStatus(order, "Delivery Attempt Failed",
                "Could not complete delivery (" + note + "). The pharmacy will reassign your order.");
        return toAssignmentResponse(da, false);
    }

    // ==================== CUSTOMER LIVE TRACKING ====================

    @Transactional(readOnly = true)
    public LiveTrackingResponse getCustomerLiveTracking(Long customerId, Long orderId) {
        CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        LiveTrackingResponse resp = new LiveTrackingResponse();
        resp.setOrderId(order.getId());
        resp.setOrderNumber(order.getOrderNumber());
        resp.setStatus(order.getStatus());
        resp.setStatusNote(order.getStatusNote());
        resp.setPharmacyName(order.getPharmacy().getName());
        resp.setPharmacyAddress(order.getPharmacy().getAddress());
        resp.setPickupLat(order.getPharmacy().getLatitude());
        resp.setPickupLng(order.getPharmacy().getLongitude());
        resp.setDropLat(order.getDeliveryLat());
        resp.setDropLng(order.getDeliveryLng());
        resp.setDistanceKm(order.getDistanceKm());
        resp.setRoadDistanceKm(order.getRoadDistanceKm());
        resp.setEstimatedDeliveryMinutes(order.getEstimatedDeliveryMinutes());
        resp.setUpdatedAt(order.getUpdatedAt());

        // Share OTP strictly with authenticated owning customer while awaiting delivery
        if (order.getStatus() != OrderStatus.DELIVERED && order.getStatus() != OrderStatus.CANCELLED
                && order.getStatus() != OrderStatus.REJECTED) {
            resp.setDeliveryOtp(order.getDeliveryOtp());
        }

        // Security rule: expose delivery partner location ONLY during active delivery window
        if (PARTNER_VISIBLE_LOCATION_STATES.contains(order.getStatus()) && order.getDeliveryPartnerId() != null) {
            partnerRepository.findById(order.getDeliveryPartnerId()).ifPresent(p -> {
                resp.setPartnerName(p.getFullName());
                resp.setPartnerPhone(p.getPhone());
                if (p.getCurrentLatitude() != null && p.getCurrentLongitude() != null) {
                    resp.setPartnerLocationShared(true);
                    resp.setPartnerLat(p.getCurrentLatitude());
                    resp.setPartnerLng(p.getCurrentLongitude());
                    resp.setPartnerLocationUpdatedAt(p.getLocationUpdatedAt());
                }
            });
        }
        return resp;
    }

    // ==================== HELPERS ====================

    private DeliveryPartner pickNearestPartner(List<DeliveryPartner> candidates, Double pickupLat, Double pickupLng) {
        if (candidates.isEmpty()) return null;
        if (pickupLat == null || pickupLng == null) {
            return candidates.stream()
                    .min(Comparator.comparingInt(DeliveryPartner::getCompletedDeliveries))
                    .orElse(candidates.get(0));
        }
        return candidates.stream()
                .filter(p -> p.getCurrentLatitude() == null || p.getCurrentLongitude() == null
                        || RoutingService.haversineKm(p.getCurrentLatitude(), p.getCurrentLongitude(), pickupLat, pickupLng) <= MAX_PARTNER_RADIUS_KM)
                .min(Comparator.comparingDouble(p -> (p.getCurrentLatitude() == null || p.getCurrentLongitude() == null)
                        ? MAX_PARTNER_RADIUS_KM
                        : RoutingService.haversineKm(p.getCurrentLatitude(), p.getCurrentLongitude(), pickupLat, pickupLng)))
                .orElse(null);
    }

    private DeliveryPartner getPartner(Long id) {
        return partnerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Delivery partner not found: " + id));
    }

    private DeliveryAssignment getOwnedAssignment(Long partnerId, Long assignmentId) {
        return assignmentRepository.findByIdAndPartnerId(assignmentId, partnerId)
                .orElseThrow(() -> new ForbiddenException("Assignment not found or belongs to another delivery partner"));
    }

    private void recordHistory(CustomerOrder order, OrderStatus from, OrderStatus to, String actor, String note) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setChangedBy(actor);
        h.setNote(note);
        historyRepository.save(h);
    }

    private DeliveryPartnerResponse toPartnerResponse(DeliveryPartner p) {
        DeliveryPartnerResponse r = new DeliveryPartnerResponse();
        r.setId(p.getId());
        r.setFullName(p.getFullName());
        r.setEmail(p.getEmail());
        r.setPhone(p.getPhone());
        r.setVehicleType(p.getVehicleType());
        r.setVehicleNumber(p.getVehicleNumber());
        r.setActive(p.isActive());
        r.setOnlineAvailable(p.isOnlineAvailable());
        r.setBusy(p.isBusy());
        r.setCurrentLatitude(p.getCurrentLatitude());
        r.setCurrentLongitude(p.getCurrentLongitude());
        r.setCompletedDeliveries(p.getCompletedDeliveries());
        r.setRejectedAssignments(p.getRejectedAssignments());
        r.setFailedDeliveries(p.getFailedDeliveries());
        r.setAvgDeliveryMinutes(p.getAvgDeliveryMinutes());
        return r;
    }

    private DeliveryAssignmentResponse toAssignmentResponse(DeliveryAssignment da, boolean includeCustomerPii) {
        CustomerOrder o = da.getOrder();
        DeliveryAssignmentResponse r = new DeliveryAssignmentResponse();
        r.setId(da.getId());
        r.setOrderId(o.getId());
        r.setOrderNumber(o.getOrderNumber());
        r.setOrderStatus(o.getStatus());
        r.setStatus(da.getStatus());
        r.setPartnerId(da.getPartner().getId());
        r.setPartnerName(da.getPartner().getFullName());
        r.setPartnerPhone(da.getPartner().getPhone());
        r.setPharmacyName(o.getPharmacy().getName());
        r.setPharmacyAddress(o.getPharmacy().getAddress());
        r.setPharmacyPhone(o.getPharmacy().getPhone());
        r.setPickupLat(o.getPharmacy().getLatitude());
        r.setPickupLng(o.getPharmacy().getLongitude());
        // Protect customer PII until partner has accepted the assignment
        r.setDeliveryArea(o.getDeliveryCity() != null ? o.getDeliveryCity() : "Local Delivery Area");
        if (includeCustomerPii) {
            r.setRecipientName(o.getRecipientName());
            r.setDeliveryAddress(o.getDeliveryAddress());
            r.setRecipientPhone(o.getRecipientPhone());
            r.setDropLat(o.getDeliveryLat());
            r.setDropLng(o.getDeliveryLng());
        } else {
            r.setRecipientName("Protected until accepted");
            r.setDeliveryAddress(r.getDeliveryArea());
            r.setRecipientPhone("Hidden");
        }
        r.setPaymentMode(o.getPaymentMode());
        r.setTotalAmount(o.getTotalAmount());
        r.setDistanceToPickupKm(da.getDistanceToPickupKm());
        r.setRoadDistanceKm(o.getRoadDistanceKm());
        r.setEstimatedDeliveryMinutes(o.getEstimatedDeliveryMinutes());
        r.setReason(da.getReason());
        r.setAssignedAt(da.getAssignedAt());
        r.setAcceptedAt(da.getAcceptedAt());
        r.setPickedUpAt(da.getPickedUpAt());
        r.setCompletedAt(da.getCompletedAt());
        return r;
    }
}
