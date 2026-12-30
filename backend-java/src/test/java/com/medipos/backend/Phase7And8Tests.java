package com.medipos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medipos.backend.exception.ForbiddenException;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.security.AuthenticatedUser;
import com.medipos.backend.security.JwtService;
import com.medipos.backend.security.TenantContext;
import com.medipos.backend.service.DeliveryService;
import com.medipos.backend.service.OrderEventPublisher;
import com.medipos.backend.service.RoutingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class Phase7And8Tests {

    @Mock private DeliveryPartnerRepository partnerRepository;
    @Mock private DeliveryAssignmentRepository assignmentRepository;
    @Mock private CustomerOrderRepository orderRepository;
    @Mock private OrderStatusHistoryRepository historyRepository;
    @Mock private OrderEventPublisher eventPublisher;
    @Mock private TenantContext tenantContext;

    private DeliveryService deliveryService;
    private JwtService jwtService;

    @BeforeEach
    void setup() {
        RoutingService routingService = new RoutingService(false, "http://invalid", new ObjectMapper());
        jwtService = new JwtService("MediPOSAI2026SecureJWTSigningKeyMustBeAtLeast256BitsLongForHS256!", 3600000);
        deliveryService = new DeliveryService(
                partnerRepository, assignmentRepository, orderRepository, historyRepository,
                routingService, eventPublisher, new BCryptPasswordEncoder(), jwtService, tenantContext
        );
    }

    @Test
    void assignmentRejectedBeforePharmacyReadyForPickup() {
        Pharmacy ph = makePharmacy(1L, 12.9716, 77.5946);
        CustomerOrder order = makeOrder(10L, ph, OrderStatus.PREPARING);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        doNothing().when(tenantContext).assertPharmacyAccess(1L);

        assertThrows(IllegalStateException.class, () -> deliveryService.assignOrder(10L, null));
    }

    @Test
    void autoAssignPicksNearestOnlinePartnerAndGeneratesOtp() {
        Pharmacy ph = makePharmacy(1L, 12.9716, 77.5946);
        CustomerOrder order = makeOrder(10L, ph, OrderStatus.READY_FOR_PICKUP);

        DeliveryPartner near = makePartner(1L, "Near Rider", 12.9740, 77.5960, true, false);
        DeliveryPartner far = makePartner(2L, "Far Rider", 12.9300, 77.6300, true, false);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(assignmentRepository.findFirstByOrderIdAndStatusIn(eq(10L), any())).thenReturn(Optional.empty());
        when(assignmentRepository.findByOrderIdOrderByAssignedAtDesc(10L)).thenReturn(List.of());
        when(partnerRepository.findByActiveTrueAndOnlineAvailableTrueAndBusyFalse()).thenReturn(List.of(far, near));
        when(assignmentRepository.save(any())).thenAnswer(inv -> {
            DeliveryAssignment da = inv.getArgument(0);
            da.setId(99L);
            return da;
        });
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        var resp = deliveryService.assignOrder(10L, null);
        assertEquals(1L, resp.getPartnerId());
        assertEquals("Near Rider", resp.getPartnerName());
        assertNotNull(order.getDeliveryOtp());
        assertEquals(6, order.getDeliveryOtp().length());
    }

    @Test
    void otpVerificationConfirmsDeliveryAndBlocksWrongOtp() {
        Pharmacy ph = makePharmacy(1L, 12.9716, 77.5946);
        CustomerOrder order = makeOrder(10L, ph, OrderStatus.OUT_FOR_DELIVERY);
        order.setDeliveryOtp("482910");
        order.setPaymentMode("COD");
        order.setPaymentStatus("PENDING");

        DeliveryPartner partner = makePartner(1L, "Ravi", 12.9716, 77.5946, true, true);
        DeliveryAssignment da = new DeliveryAssignment();
        da.setId(5L);
        da.setOrder(order);
        da.setPartner(partner);
        da.setStatus(DeliveryAssignmentStatus.OUT_FOR_DELIVERY);

        when(assignmentRepository.findByIdAndPartnerId(5L, 1L)).thenReturn(Optional.of(da));
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(partnerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(assignmentRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        // Wrong OTP rejected and increments attempts
        assertThrows(IllegalArgumentException.class, () -> deliveryService.confirmDeliveryWithOtp(1L, 5L, "000000"));
        assertEquals(1, order.getOtpAttempts());
        assertEquals(OrderStatus.OUT_FOR_DELIVERY, order.getStatus());

        // Valid OTP confirms delivery, updates stats & frees partner
        var done = deliveryService.confirmDeliveryWithOtp(1L, 5L, "482910");
        assertEquals(DeliveryAssignmentStatus.DELIVERED, done.getStatus());
        assertEquals(OrderStatus.DELIVERED, order.getStatus());
        assertEquals("PAID", order.getPaymentStatus());
        assertFalse(partner.isBusy());
        assertEquals(1, partner.getCompletedDeliveries());
    }

    @Test
    void partnerRejectionFreesPartnerAndReturnsOrderForReassignment() {
        Pharmacy ph = makePharmacy(1L, 12.9716, 77.5946);
        CustomerOrder order = makeOrder(10L, ph, OrderStatus.ASSIGNED_FOR_DELIVERY);
        order.setDeliveryPartnerId(1L);

        DeliveryPartner partner = makePartner(1L, "Ravi", 12.9716, 77.5946, true, true);
        DeliveryAssignment da = new DeliveryAssignment();
        da.setId(5L);
        da.setOrder(order);
        da.setPartner(partner);
        da.setStatus(DeliveryAssignmentStatus.ACCEPTED);

        when(assignmentRepository.findByIdAndPartnerId(5L, 1L)).thenReturn(Optional.of(da));
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(partnerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(assignmentRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        var rejected = deliveryService.rejectAssignment(1L, 5L, "Bike puncture");
        assertEquals(DeliveryAssignmentStatus.REJECTED, rejected.getStatus());
        assertEquals(OrderStatus.READY_FOR_PICKUP, order.getStatus());
        assertNull(order.getDeliveryPartnerId());
        assertFalse(partner.isBusy());
        assertEquals(1, partner.getRejectedAssignments());
    }

    @Test
    void partnerLocationHiddenAfterDeliveryAndCrossPartnerAccessBlocked() {
        Pharmacy ph = makePharmacy(1L, 12.9716, 77.5946);
        CustomerOrder delivered = makeOrder(10L, ph, OrderStatus.DELIVERED);
        delivered.setDeliveryPartnerId(1L);
        delivered.setDeliveryOtp("123456");

        when(orderRepository.findByIdAndCustomerId(10L, 42L)).thenReturn(Optional.of(delivered));
        var tracking = deliveryService.getCustomerLiveTracking(42L, 10L);
        assertFalse(tracking.isPartnerLocationShared());
        assertNull(tracking.getPartnerLat());
        assertNull(tracking.getDeliveryOtp());

        // Cross-partner access denied
        when(assignmentRepository.findByIdAndPartnerId(5L, 2L)).thenReturn(Optional.empty());
        assertThrows(ForbiddenException.class, () -> deliveryService.acceptAssignment(2L, 5L));
    }

    @Test
    void deliveryPartnerJwtContainsProperRoleAndUserType() {
        DeliveryPartner p = makePartner(7L, "Kiran", 12.97, 77.59, true, false);
        String token = jwtService.generateDeliveryPartnerToken(p);
        assertTrue(jwtService.isTokenValid(token));
        assertEquals("DELIVERY_PARTNER", jwtService.extractRole(token));
        var claims = jwtService.parseClaims(token);
        assertEquals("DELIVERY_PARTNER", claims.get("userType"));
        assertEquals(7, ((Number) claims.get("userId")).intValue());
    }

    private Pharmacy makePharmacy(Long id, double lat, double lng) {
        Pharmacy p = new Pharmacy();
        p.setId(id);
        p.setPharmacyCode("PHM-1");
        p.setName("Test Pharmacy");
        p.setAddress("100ft Rd");
        p.setPhone("9999999999");
        p.setLatitude(lat);
        p.setLongitude(lng);
        return p;
    }

    private CustomerOrder makeOrder(Long id, Pharmacy ph, OrderStatus status) {
        Customer c = new Customer();
        c.setId(42L);
        c.setFullName("Customer");
        CustomerOrder o = new CustomerOrder();
        o.setId(id);
        o.setOrderNumber("QM-1001");
        o.setCustomer(c);
        o.setPharmacy(ph);
        o.setStatus(status);
        o.setRecipientName("Asha");
        o.setRecipientPhone("9888888888");
        o.setDeliveryAddress("Koramangala");
        o.setDeliveryCity("Bengaluru");
        o.setTotalAmount(new BigDecimal("199.00"));
        return o;
    }

    private DeliveryPartner makePartner(Long id, String name, double lat, double lng, boolean online, boolean busy) {
        DeliveryPartner p = new DeliveryPartner();
        p.setId(id);
        p.setFullName(name);
        p.setEmail(name.toLowerCase().replace(" ", "") + "@fleet.test");
        p.setPhone("9111111111");
        p.setPasswordHash("hash");
        p.setActive(true);
        p.setOnlineAvailable(online);
        p.setBusy(busy);
        p.setCurrentLatitude(lat);
        p.setCurrentLongitude(lng);
        return p;
    }
}
