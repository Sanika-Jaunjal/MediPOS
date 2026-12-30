package com.medipos.backend.service;

import com.medipos.backend.dto.*;
import com.medipos.backend.exception.ForbiddenException;
import com.medipos.backend.exception.ResourceNotFoundException;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.security.AuthenticatedUser;
import com.medipos.backend.security.TenantContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class QuickMedOrderService {

    private static final BigDecimal DELIVERY_FEE = new BigDecimal("29.00");
    private static final BigDecimal FREE_DELIVERY_THRESHOLD = new BigDecimal("499.00");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "application/pdf"
    );

    private final CustomerRepository customerRepository;
    private final CustomerAddressRepository addressRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final MedicineRepository medicineRepository;
    private final BatchRepository batchRepository;
    private final PharmacyRepository pharmacyRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final CustomerOrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final StockReservationRepository reservationRepository;
    private final InventoryMovementRepository movementRepository;
    private final InvoiceRepository invoiceRepository;
    private final QuickMedCatalogService catalogService;
    private final RoutingService routingService;
    private final PaymentService paymentService;
    private final OrderEventPublisher eventPublisher;
    private final TenantContext tenantContext;
    private final Path prescriptionStorageDir;

    public QuickMedOrderService(
            CustomerRepository customerRepository,
            CustomerAddressRepository addressRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            MedicineRepository medicineRepository,
            BatchRepository batchRepository,
            PharmacyRepository pharmacyRepository,
            PrescriptionRepository prescriptionRepository,
            CustomerOrderRepository orderRepository,
            OrderStatusHistoryRepository historyRepository,
            PaymentTransactionRepository paymentRepository,
            StockReservationRepository reservationRepository,
            InventoryMovementRepository movementRepository,
            InvoiceRepository invoiceRepository,
            QuickMedCatalogService catalogService,
            RoutingService routingService,
            PaymentService paymentService,
            OrderEventPublisher eventPublisher,
            TenantContext tenantContext,
            @Value("${app.uploads.prescriptions-dir:./uploads/prescriptions}") String uploadDir) {
        this.customerRepository = customerRepository;
        this.addressRepository = addressRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.medicineRepository = medicineRepository;
        this.batchRepository = batchRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.paymentRepository = paymentRepository;
        this.reservationRepository = reservationRepository;
        this.movementRepository = movementRepository;
        this.invoiceRepository = invoiceRepository;
        this.catalogService = catalogService;
        this.routingService = routingService;
        this.paymentService = paymentService;
        this.eventPublisher = eventPublisher;
        this.tenantContext = tenantContext;
        this.prescriptionStorageDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    // ==================== CART ====================

    @Transactional(readOnly = true)
    public CartResponse getCart(Long customerId) {
        Cart cart = cartRepository.findByCustomerId(customerId).orElse(null);
        return toCartResponse(cart);
    }

    @Transactional
    public CartResponse addToCart(Long customerId, CartItemRequest req) {
        Medicine med = medicineRepository.findById(req.getMedicineId())
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + req.getMedicineId()));
        if (med.getPharmacy() == null || !med.getPharmacy().isDiscoverableOnline()) {
            throw new IllegalStateException("This pharmacy is currently offline or unavailable for online orders");
        }

        int available = catalogService.computeAvailableOnlineStock(med);
        if (available <= 0) {
            throw new IllegalArgumentException(med.getName() + " is currently out of stock");
        }

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        Cart cart = cartRepository.findByCustomerId(customerId).orElseGet(() -> {
            Cart c = new Cart();
            c.setCustomer(customer);
            return cartRepository.save(c);
        });

        if (cart.getPharmacy() != null && !cart.getItems().isEmpty()
                && !cart.getPharmacy().getId().equals(med.getPharmacy().getId())) {
            if (!req.isClearExistingCart()) {
                throw new IllegalStateException(
                        "Your cart contains items from " + cart.getPharmacy().getName()
                                + ". Clear your cart or confirm switching pharmacies.");
            }
            cart.getItems().clear();
        }

        cart.setPharmacy(med.getPharmacy());
        CartItem existing = cart.getItems().stream()
                .filter(i -> i.getMedicine().getId().equals(med.getId()))
                .findFirst()
                .orElse(null);

        int desiredQty = (existing != null ? existing.getQuantity() : 0) + req.getQuantity();
        if (desiredQty > available) {
            throw new IllegalArgumentException(
                    "Only " + available + " unit(s) of " + med.getName() + " available at " + med.getPharmacy().getName());
        }

        if (existing != null) {
            existing.setQuantity(desiredQty);
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setMedicine(med);
            item.setQuantity(desiredQty);
            cart.getItems().add(item);
        }

        return toCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse updateCartItem(Long customerId, Long itemId, int quantity) {
        CartItem item = cartItemRepository.findByIdAndCartCustomerId(itemId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found: " + itemId));
        int available = catalogService.computeAvailableOnlineStock(item.getMedicine());
        if (quantity > available) {
            throw new IllegalArgumentException(
                    "Only " + available + " unit(s) of " + item.getMedicine().getName() + " available");
        }
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return toCartResponse(item.getCart());
    }

    @Transactional
    public CartResponse removeCartItem(Long customerId, Long itemId) {
        CartItem item = cartItemRepository.findByIdAndCartCustomerId(itemId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found: " + itemId));
        Cart cart = item.getCart();
        cart.getItems().remove(item);
        if (cart.getItems().isEmpty()) {
            cart.setPharmacy(null);
        }
        return toCartResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse clearCart(Long customerId) {
        Cart cart = cartRepository.findByCustomerId(customerId).orElse(null);
        if (cart != null) {
            cart.getItems().clear();
            cart.setPharmacy(null);
            cartRepository.save(cart);
        }
        return toCartResponse(cart);
    }

    // ==================== PAYMENTS ====================

    @Transactional
    public PaymentInitiateResponse initiatePayment(Long customerId, String paymentMode) {
        Cart cart = cartRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Your cart is empty"));
        if (cart.getItems().isEmpty() || cart.getPharmacy() == null) {
            throw new IllegalArgumentException("Your cart is empty");
        }
        CartResponse summary = toCartResponse(cart);
        String gatewayOrderId = paymentService.createGatewayOrderId();
        String mode = paymentMode != null && !paymentMode.isBlank() ? paymentMode.trim().toUpperCase() : "UPI";

        PaymentTransaction tx = new PaymentTransaction();
        tx.setCustomerId(customerId);
        tx.setGatewayOrderId(gatewayOrderId);
        tx.setPaymentMode(mode);
        tx.setAmount(summary.getTotalAmount());
        tx.setCurrency("INR");
        tx.setStatus("INITIATED");
        paymentRepository.save(tx);

        PaymentInitiateResponse resp = new PaymentInitiateResponse();
        resp.setGatewayOrderId(gatewayOrderId);
        resp.setAmount(summary.getTotalAmount());
        resp.setAmountInPaise(summary.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue());
        resp.setCurrency("INR");
        resp.setSandboxMode(paymentService.isSandboxMode());
        if (paymentService.isSandboxMode()) {
            String hintPayId = "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
            resp.setSandboxHintPaymentId(hintPayId);
            resp.setSandboxHintSignature(paymentService.computeSignature(gatewayOrderId, hintPayId));
        }
        return resp;
    }

    @Transactional
    public Map<String, Object> verifyPayment(Long customerId, PaymentVerifyRequest req) {
        PaymentTransaction tx = paymentRepository.findByGatewayOrderId(req.getGatewayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment transaction not found: " + req.getGatewayOrderId()));
        if (!tx.getCustomerId().equals(customerId)) {
            throw new ForbiddenException("Payment transaction belongs to another customer");
        }

        if (Boolean.TRUE.equals(req.getSimulateFailure())) {
            String reason = req.getFailureReason() != null && !req.getFailureReason().isBlank()
                    ? req.getFailureReason().trim() : "Payment declined by gateway";
            tx.setStatus("FAILED");
            tx.setSignatureValid(false);
            tx.setFailureReason(reason);
            paymentRepository.save(tx);
            if (tx.getOrder() != null) {
                CustomerOrder order = tx.getOrder();
                order.setPaymentStatus("FAILED");
                order.setPaymentFailureReason(reason);
                rejectOrCancelOrder(order, OrderStatus.CANCELLED, "Payment failed: " + reason, "Payment Gateway");
            }
            return Map.of("verified", false, "status", "FAILED", "reason", reason);
        }

        boolean valid = paymentService.verifySignature(
                req.getGatewayOrderId(), req.getGatewayPaymentId(), req.getPaymentSignature());
        tx.setGatewayPaymentId(req.getGatewayPaymentId());
        tx.setSignatureValid(valid);
        if (!valid) {
            tx.setStatus("FAILED");
            tx.setFailureReason("Invalid HMAC payment signature");
            paymentRepository.save(tx);
            if (tx.getOrder() != null) {
                CustomerOrder order = tx.getOrder();
                order.setPaymentStatus("FAILED");
                order.setPaymentFailureReason("Invalid HMAC payment signature");
                rejectOrCancelOrder(order, OrderStatus.CANCELLED, "Payment signature verification failed", "Payment Gateway");
            }
            throw new IllegalArgumentException("Payment signature verification failed");
        }

        tx.setStatus("VERIFIED");
        paymentRepository.save(tx);
        if (tx.getOrder() != null) {
            CustomerOrder order = tx.getOrder();
            order.setPaymentStatus("PAID");
            order.setPaymentReference(req.getGatewayPaymentId());
            orderRepository.save(order);
        }
        return Map.of(
                "verified", true,
                "status", "VERIFIED",
                "gatewayOrderId", tx.getGatewayOrderId(),
                "gatewayPaymentId", tx.getGatewayPaymentId()
        );
    }

    // ==================== PRESCRIPTIONS ====================

    @Transactional
    public PrescriptionResponse uploadPrescription(
            Long customerId, Long pharmacyId, String doctorName, String patientNotes, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Prescription file is required");
        }
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!ALLOWED_MIME_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Only JPEG, PNG, WebP images or PDF prescriptions are allowed");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Prescription file size must not exceed 5 MB");
        }

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        Pharmacy pharmacy = null;
        if (pharmacyId != null) {
            pharmacy = pharmacyRepository.findById(pharmacyId)
                    .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found: " + pharmacyId));
        }

        String originalName = sanitizeFilename(file.getOriginalFilename());
        String ext = extractExtension(originalName, contentType);
        String storedName = UUID.randomUUID() + ext;

        try {
            Files.createDirectories(prescriptionStorageDir);
            Path target = prescriptionStorageDir.resolve(storedName).normalize();
            if (!target.startsWith(prescriptionStorageDir)) {
                throw new IllegalArgumentException("Invalid file path");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new RuntimeException("Failed to store prescription file: " + ex.getMessage(), ex);
        }

        Prescription rx = new Prescription();
        rx.setCustomer(customer);
        rx.setPharmacy(pharmacy);
        rx.setOriginalFilename(originalName);
        rx.setStoredFilename(storedName);
        rx.setContentType(contentType);
        rx.setFileSize(file.getSize());
        rx.setDoctorName(doctorName != null && !doctorName.isBlank() ? doctorName.trim() : null);
        rx.setPatientNotes(patientNotes != null && !patientNotes.isBlank() ? patientNotes.trim() : null);
        rx.setStatus(PrescriptionStatus.PENDING_REVIEW);

        return toPrescriptionResponse(prescriptionRepository.save(rx));
    }

    @Transactional(readOnly = true)
    public List<PrescriptionResponse> listCustomerPrescriptions(Long customerId) {
        return prescriptionRepository.findByCustomerIdOrderByUploadedAtDesc(customerId).stream()
                .map(this::toPrescriptionResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Path getAuthorizedPrescriptionFile(Long prescriptionId) {
        Prescription rx = prescriptionRepository.findById(prescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + prescriptionId));
        AuthenticatedUser user = tenantContext.getCurrentUser();
        if (user == null) {
            throw new ForbiddenException("Authentication required");
        }
        if (user.isCustomer()) {
            if (!rx.getCustomer().getId().equals(user.getUserId())) {
                throw new ForbiddenException("Access denied to this prescription");
            }
        } else if (!user.isSuperAdmin()) {
            if (rx.getPharmacy() == null || !rx.getPharmacy().getId().equals(user.getPharmacyId())) {
                throw new ForbiddenException("Access denied: prescription belongs to another pharmacy");
            }
        }
        Path path = prescriptionStorageDir.resolve(rx.getStoredFilename()).normalize();
        if (!path.startsWith(prescriptionStorageDir) || !Files.exists(path)) {
            throw new ResourceNotFoundException("Prescription file not found on disk");
        }
        return path;
    }

    @Transactional(readOnly = true)
    public Prescription getPrescriptionEntity(Long id) {
        return prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + id));
    }

    @Transactional(readOnly = true)
    public PageResponse<PrescriptionResponse> listPharmacyPrescriptions(int page, int size) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        if (pharmacyId == null) {
            return new PageResponse<>(List.of(), page, size, 0);
        }
        Page<PrescriptionResponse> res = prescriptionRepository
                .findByPharmacyIdOrderByUploadedAtDesc(pharmacyId, PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size))))
                .map(this::toPrescriptionResponse);
        return PageResponse.fromPage(res);
    }

    @Transactional
    public PrescriptionResponse verifyPrescription(Long prescriptionId, PrescriptionVerifyRequest req) {
        Prescription rx = prescriptionRepository.findById(prescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Prescription not found: " + prescriptionId));
        if (rx.getPharmacy() != null) {
            tenantContext.assertPharmacyAccess(rx.getPharmacy().getId());
        }
        if (req.getStatus() == PrescriptionStatus.PENDING_REVIEW) {
            throw new IllegalArgumentException("Status must be APPROVED or REJECTED");
        }

        AuthenticatedUser user = tenantContext.getCurrentUser();
        String actor = user != null ? user.getEmail() : "Pharmacist";
        rx.setStatus(req.getStatus());
        rx.setVerificationNotes(req.getNotes() != null && !req.getNotes().isBlank() ? req.getNotes().trim() : null);
        rx.setVerifiedByUserId(user != null ? user.getUserId() : null);
        rx.setVerifiedByName(actor);
        rx.setVerifiedAt(LocalDateTime.now());
        Prescription saved = prescriptionRepository.save(rx);

        // Automatically sync linked order waiting on verification
        orderRepository.findByPrescriptionId(rx.getId()).ifPresent(order -> {
            if (order.getStatus() == OrderStatus.PRESCRIPTION_REVIEW
                    || order.getStatus() == OrderStatus.PENDING
                    || order.getStatus() == OrderStatus.ACCEPTED) {
                if (req.getStatus() == PrescriptionStatus.APPROVED) {
                    if (order.getStatus() == OrderStatus.ACCEPTED) {
                        commitAndMoveStatus(order, OrderStatus.PRESCRIPTION_VERIFIED,
                                "Prescription approved by pharmacist", actor);
                    } else if (order.getStatus() == OrderStatus.PRESCRIPTION_REVIEW) {
                        commitAndMoveStatus(order, OrderStatus.PRESCRIPTION_VERIFIED,
                                "Prescription approved by pharmacist", actor);
                    }
                } else {
                    rejectOrCancelOrder(order, OrderStatus.REJECTED,
                            "Prescription rejected: " + (saved.getVerificationNotes() != null ? saved.getVerificationNotes() : "Please upload a valid prescription"),
                            actor);
                }
            }
        });

        return toPrescriptionResponse(saved);
    }

    // ==================== CHECKOUT & ORDERS ====================

    @Transactional
    public CustomerOrderResponse checkout(Long customerId, CheckoutRequest req) {
        // Idempotency check to avoid duplicate orders
        if (req.getIdempotencyKey() != null && !req.getIdempotencyKey().isBlank()) {
            Optional<CustomerOrder> dup = orderRepository.findByIdempotencyKey(req.getIdempotencyKey().trim());
            if (dup.isPresent() && dup.get().getCustomer().getId().equals(customerId)) {
                return toOrderResponse(dup.get());
            }
        }

        Cart cart = cartRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Your cart is empty"));
        if (cart.getItems().isEmpty() || cart.getPharmacy() == null) {
            throw new IllegalArgumentException("Your cart is empty");
        }

        Pharmacy pharmacy = pharmacyRepository.findById(cart.getPharmacy().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Pharmacy not found"));
        if (!pharmacy.isDiscoverableOnline()) {
            throw new IllegalStateException(pharmacy.getName() + " is currently offline and not accepting online orders");
        }

        // Resolve delivery address & coordinates
        String recipientName;
        String recipientPhone;
        String deliveryAddress;
        String deliveryCity;
        String deliveryPostalCode;
        Double custLat = req.getCustomerLat();
        Double custLng = req.getCustomerLng();

        if (req.getAddressId() != null) {
            CustomerAddress addr = addressRepository.findByIdAndCustomerId(req.getAddressId(), customerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Saved address not found"));
            recipientName = addr.getRecipientName();
            recipientPhone = addr.getPhone();
            deliveryAddress = addr.getAddressLine1()
                    + (addr.getAddressLine2() != null && !addr.getAddressLine2().isBlank() ? ", " + addr.getAddressLine2() : "");
            deliveryCity = addr.getCity();
            deliveryPostalCode = addr.getPostalCode();
            if (custLat == null) custLat = addr.getLatitude();
            if (custLng == null) custLng = addr.getLongitude();
        } else {
            if (req.getRecipientName() == null || req.getRecipientName().isBlank()
                    || req.getRecipientPhone() == null || req.getRecipientPhone().isBlank()
                    || req.getDeliveryAddress() == null || req.getDeliveryAddress().isBlank()) {
                throw new IllegalArgumentException("Delivery address (or saved addressId) is required");
            }
            recipientName = req.getRecipientName().trim();
            recipientPhone = req.getRecipientPhone().trim();
            deliveryAddress = req.getDeliveryAddress().trim();
            deliveryCity = req.getDeliveryCity() != null ? req.getDeliveryCity().trim() : null;
            deliveryPostalCode = req.getDeliveryPostalCode() != null ? req.getDeliveryPostalCode().trim() : null;
        }

        // Revalidate 6 KM eligibility radius when customer coords are supplied
        RoutingService.RouteEstimate route = routingService.estimateRoute(
                custLat, custLng, pharmacy.getLatitude(), pharmacy.getLongitude());
        if (route != null && route.haversineDistanceKm() > RoutingService.MAX_ELIGIBILITY_RADIUS_KM) {
            throw new IllegalStateException(
                    pharmacy.getName() + " is " + route.haversineDistanceKm()
                            + " km away, outside the " + RoutingService.MAX_ELIGIBILITY_RADIUS_KM + " km QuickMed delivery radius.");
        }

        boolean needsRx = cart.getItems().stream()
                .anyMatch(ci -> QuickMedCatalogService.requiresPrescription(ci.getMedicine().getSchedule()));

        Prescription rx = null;
        if (req.getPrescriptionId() != null) {
            rx = prescriptionRepository.findByIdAndCustomerId(req.getPrescriptionId(), customerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Prescription not found"));
            if (rx.getStatus() == PrescriptionStatus.REJECTED) {
                throw new IllegalArgumentException("Selected prescription was rejected. Please upload a valid prescription.");
            }
            if (rx.getPharmacy() == null) {
                rx.setPharmacy(pharmacy);
                prescriptionRepository.save(rx);
            }
        }
        if (needsRx && rx == null) {
            throw new IllegalArgumentException("One or more medicines require a valid prescription upload before checkout");
        }

        String paymentMode = req.getPaymentMode() != null && !req.getPaymentMode().isBlank()
                ? req.getPaymentMode().trim().toUpperCase() : "COD";
        String paymentStatus = "PENDING";
        String paymentRef = null;
        PaymentTransaction linkedTx = null;

        if (!"COD".equals(paymentMode)) {
            if (req.getGatewayOrderId() != null && !req.getGatewayOrderId().isBlank()) {
                linkedTx = paymentRepository.findByGatewayOrderId(req.getGatewayOrderId().trim())
                        .orElseThrow(() -> new ResourceNotFoundException("Payment order not found"));
                if (!linkedTx.getCustomerId().equals(customerId)) {
                    throw new ForbiddenException("Payment order belongs to another customer");
                }
                if ("VERIFIED".equalsIgnoreCase(linkedTx.getStatus())) {
                    paymentStatus = "PAID";
                    paymentRef = linkedTx.getGatewayPaymentId();
                } else if (req.getGatewayPaymentId() != null && req.getPaymentSignature() != null) {
                    boolean valid = paymentService.verifySignature(
                            req.getGatewayOrderId(), req.getGatewayPaymentId(), req.getPaymentSignature());
                    if (!valid) {
                        linkedTx.setStatus("FAILED");
                        linkedTx.setSignatureValid(false);
                        linkedTx.setFailureReason("Invalid HMAC payment signature during checkout");
                        paymentRepository.save(linkedTx);
                        throw new IllegalArgumentException("Payment verification failed. Order was not placed.");
                    }
                    linkedTx.setGatewayPaymentId(req.getGatewayPaymentId());
                    linkedTx.setSignatureValid(true);
                    linkedTx.setStatus("VERIFIED");
                    paymentRepository.save(linkedTx);
                    paymentStatus = "PAID";
                    paymentRef = req.getGatewayPaymentId();
                } else {
                    throw new IllegalArgumentException("Online payment must be verified before placing the order");
                }
            } else {
                // Direct UPI/CARD without pre-initiated gateway intent: keep PENDING for confirmation
                paymentStatus = "PENDING";
            }
        }

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        CustomerOrder order = new CustomerOrder();
        long nextNum = 1001 + orderRepository.countByPharmacyId(pharmacy.getId());
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        order.setOrderNumber("QM-" + pharmacy.getPharmacyCode() + "-" + nextNum + "-" + uniqueSuffix);
        order.setCustomer(customer);
        order.setPharmacy(pharmacy);
        order.setPrescription(rx);
        order.setRequiresPrescription(needsRx);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentMode(paymentMode);
        order.setPaymentStatus(paymentStatus);
        order.setPaymentReference(paymentRef);
        order.setRefundStatus("NONE");
        order.setIdempotencyKey(req.getIdempotencyKey() != null && !req.getIdempotencyKey().isBlank()
                ? req.getIdempotencyKey().trim() : null);
        if (route != null) {
            order.setDistanceKm(route.haversineDistanceKm());
            order.setRoadDistanceKm(route.roadDistanceKm());
            order.setEstimatedDeliveryMinutes(route.estimatedDeliveryMinutes());
        }
        order.setRecipientName(recipientName);
        order.setRecipientPhone(recipientPhone);
        order.setDeliveryAddress(deliveryAddress);
        order.setDeliveryCity(deliveryCity);
        order.setDeliveryPostalCode(deliveryPostalCode);
        order.setDeliveryLat(custLat);
        order.setDeliveryLng(custLng);
        order.setOrderNotes(req.getOrderNotes() != null ? req.getOrderNotes().trim() : null);

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;
        LocalDate today = LocalDate.now();
        List<StockReservation> reservations = new ArrayList<>();

        for (CartItem ci : cart.getItems()) {
            Medicine med = medicineRepository.findByIdForUpdate(ci.getMedicine().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + ci.getMedicine().getId()));
            // Ensure medicine strictly belongs to selected pharmacy
            if (med.getPharmacy() == null || !med.getPharmacy().getId().equals(pharmacy.getId())) {
                throw new IllegalStateException("Medicine " + med.getName() + " does not belong to selected pharmacy");
            }

            List<Batch> activeBatches = batchRepository.findByMedicineIdOrderByExpiryDateAscForUpdate(med.getId()).stream()
                    .filter(b -> b.getQuantity() != null && b.getQuantity() > 0
                            && b.getExpiryDate() != null && !b.getExpiryDate().isBefore(today))
                    .toList();

            int sellable = activeBatches.isEmpty()
                    ? ((med.getExpiryDate() != null && med.getExpiryDate().isBefore(today)) ? 0 : med.getStock())
                    : activeBatches.stream().mapToInt(Batch::getQuantity).sum();
            int alreadyReserved = reservationRepository.sumActiveReservedByMedicineId(med.getId());
            int available = Math.max(0, sellable - alreadyReserved);

            if (available < ci.getQuantity()) {
                throw new IllegalStateException(
                        "Insufficient non-expired live stock for " + med.getName() + " (Available: " + available + ")");
            }

            String batchNumber = activeBatches.isEmpty() ? med.getBatchNumber() : activeBatches.get(0).getBatchNumber();

            CustomerOrderItem oi = new CustomerOrderItem();
            oi.setOrder(order);
            oi.setMedicineId(med.getId());
            oi.setMedicineName(med.getName());
            oi.setGenericName(med.getGenericName());
            oi.setPackSize(med.getPackSize());
            oi.setSchedule(med.getSchedule());
            oi.setBatchNumber(batchNumber);
            oi.setQuantity(ci.getQuantity());
            oi.setUnitMrp(med.getMrp());
            oi.setGstRate(med.getGstRate());

            BigDecimal lineTotal = med.getMrp().multiply(BigDecimal.valueOf(ci.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            oi.setLineTotal(lineTotal);
            order.getItems().add(oi);

            BigDecimal gstDivisor = BigDecimal.ONE.add(
                    BigDecimal.valueOf(med.getGstRate()).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
            BigDecimal base = lineTotal.divide(gstDivisor, 2, RoundingMode.HALF_UP);
            totalGst = totalGst.add(lineTotal.subtract(base));
            subtotal = subtotal.add(lineTotal);

            // Atomic FEFO stock reservation(s)
            if (!activeBatches.isEmpty()) {
                int rem = ci.getQuantity();
                for (Batch b : activeBatches) {
                    if (rem <= 0) break;
                    int take = Math.min(rem, b.getQuantity());
                    StockReservation res = new StockReservation();
                    res.setOrder(order);
                    res.setMedicine(med);
                    res.setBatch(b);
                    res.setBatchNumber(b.getBatchNumber());
                    res.setQuantity(take);
                    res.setStatus("RESERVED");
                    reservations.add(res);
                    rem -= take;
                }
            } else {
                StockReservation res = new StockReservation();
                res.setOrder(order);
                res.setMedicine(med);
                res.setBatchNumber(med.getBatchNumber());
                res.setQuantity(ci.getQuantity());
                res.setStatus("RESERVED");
                reservations.add(res);
            }
        }

        BigDecimal deliveryFee = subtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0 ? BigDecimal.ZERO : DELIVERY_FEE;
        order.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        order.setGstAmount(totalGst.setScale(2, RoundingMode.HALF_UP));
        order.setDeliveryFee(deliveryFee.setScale(2, RoundingMode.HALF_UP));
        order.setTotalAmount(subtotal.add(deliveryFee).setScale(2, RoundingMode.HALF_UP));
        order.setStatusNote(needsRx
                ? "Order placed • stock reserved • awaiting pharmacy acceptance & prescription verification"
                : "Order placed • stock reserved • awaiting pharmacy acceptance");

        CustomerOrder saved = orderRepository.save(order);
        reservationRepository.saveAll(reservations);
        recordHistory(saved, null, OrderStatus.PENDING, "Customer #" + customerId, saved.getStatusNote());
        eventPublisher.notifyOrderStatus(saved, "Order Placed",
                "Your order " + saved.getOrderNumber() + " was received by " + pharmacy.getName() + ".");

        if (linkedTx != null) {
            linkedTx.setOrder(saved);
            paymentRepository.save(linkedTx);
        }

        // Audit movement for reservation
        for (StockReservation r : reservations) {
            InventoryMovement mv = new InventoryMovement();
            mv.setPharmacy(pharmacy);
            mv.setMedicine(r.getMedicine());
            mv.setBatchNumber(r.getBatchNumber());
            mv.setMovementType("ONLINE_RESERVE");
            mv.setQuantityChange(0);
            mv.setReason("QuickMed Order " + saved.getOrderNumber() + " reserved " + r.getQuantity() + " unit(s)");
            mv.setPerformedBy("QuickMed Customer #" + customerId);
            movementRepository.save(mv);
        }

        // Clear customer cart
        cart.getItems().clear();
        cart.setPharmacy(null);
        cartRepository.save(cart);

        return toOrderResponse(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<CustomerOrderResponse> listCustomerOrders(Long customerId, int page, int size) {
        Page<CustomerOrderResponse> res = orderRepository
                .findByCustomerIdOrderByCreatedAtDesc(customerId, PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size))))
                .map(this::toOrderResponse);
        return PageResponse.fromPage(res);
    }

    @Transactional(readOnly = true)
    public CustomerOrderResponse getCustomerOrder(Long customerId, Long orderId) {
        CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        return toOrderResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistoryResponse> getOrderTimeline(Long customerId, Long orderId) {
        CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        return mapHistory(order.getId());
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistoryResponse> getPharmacyOrderTimeline(Long orderId) {
        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        tenantContext.assertPharmacyAccess(order.getPharmacy().getId());
        return mapHistory(order.getId());
    }

    @Transactional(readOnly = true)
    public CustomerOrderResponse trackOrder(String orderNumber) {
        CustomerOrder order = orderRepository.findByOrderNumberIgnoreCase(orderNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with number: " + orderNumber));
        // Redact customer PII & address on public unauthenticated tracking endpoint
        CustomerOrderResponse dto = toOrderResponse(order);
        dto.setRecipientName("Protected");
        dto.setRecipientPhone("Hidden");
        dto.setDeliveryAddress(order.getDeliveryCity() != null ? order.getDeliveryCity() : "Protected");
        dto.setDeliveryAgentPhone(null);
        dto.setOrderNotes(null);
        return dto;
    }

    @Transactional
    public CustomerOrderResponse cancelCustomerOrder(Long customerId, Long orderId, String reason) {
        CustomerOrder order = orderRepository.findByIdAndCustomerId(orderId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (order.getStatus() == OrderStatus.PICKED_UP
                || order.getStatus() == OrderStatus.OUT_FOR_DELIVERY
                || order.getStatus() == OrderStatus.DELIVERED) {
            throw new IllegalStateException("Cannot cancel an order that has already been picked up or delivered");
        }
        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REJECTED) {
            throw new IllegalStateException("Order is already " + order.getStatus());
        }
        return toOrderResponse(rejectOrCancelOrder(order, OrderStatus.CANCELLED,
                reason != null && !reason.isBlank() ? reason : "Cancelled by customer",
                "Customer #" + customerId));
    }

    // ==================== PHARMACY STAFF FULFILLMENT ====================

    @Transactional(readOnly = true)
    public PageResponse<CustomerOrderResponse> listPharmacyOrders(OrderStatus status, int page, int size) {
        Long pharmacyId = tenantContext.resolvePharmacyId(null);
        if (pharmacyId == null) {
            return new PageResponse<>(List.of(), page, size, 0);
        }
        var pageable = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        Page<CustomerOrder> orders = status != null
                ? orderRepository.findByPharmacyIdAndStatusOrderByCreatedAtDesc(pharmacyId, status, pageable)
                : orderRepository.findByPharmacyIdOrderByCreatedAtDesc(pharmacyId, pageable);
        return PageResponse.fromPage(orders.map(this::toOrderResponse));
    }

    @Transactional
    public CustomerOrderResponse updateOrderStatus(Long orderId, OrderStatusUpdateRequest req) {
        CustomerOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        tenantContext.assertPharmacyAccess(order.getPharmacy().getId());

        AuthenticatedUser user = tenantContext.getCurrentUser();
        String actor = user != null ? user.getEmail() : "Pharmacy Staff";
        OrderStatus next = req.getStatus();

        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.REJECTED) {
            throw new IllegalStateException("Cannot update a cancelled or rejected order");
        }
        if (next == OrderStatus.REJECTED || next == OrderStatus.CANCELLED) {
            return toOrderResponse(rejectOrCancelOrder(order, next, req.getNote(), actor));
        }

        if (req.getDeliveryAgentName() != null && !req.getDeliveryAgentName().isBlank()) {
            order.setDeliveryAgentName(req.getDeliveryAgentName().trim());
        }
        if (req.getDeliveryAgentPhone() != null && !req.getDeliveryAgentPhone().isBlank()) {
            order.setDeliveryAgentPhone(req.getDeliveryAgentPhone().trim());
        }

        // Accepting a non-Rx order commits stock & creates invoice immediately.
        // For Rx orders, stock commits once prescription is verified (PRESCRIPTION_VERIFIED) or on PREPARING after verification.
        if (next == OrderStatus.ACCEPTED) {
            order.setAcceptedAt(LocalDateTime.now());
            if (!order.isRequiresPrescription()) {
                return toOrderResponse(commitAndMoveStatus(order, OrderStatus.ACCEPTED,
                        req.getNote() != null ? req.getNote() : "Order accepted & synchronized with MediPOS inventory",
                        actor));
            }
            OrderStatus prev = order.getStatus();
            order.setStatus(OrderStatus.ACCEPTED);
            order.setStatusNote(req.getNote() != null && !req.getNote().isBlank()
                    ? req.getNote().trim() : "Order accepted • please verify prescription");
            CustomerOrder saved = orderRepository.save(order);
            recordHistory(saved, prev, OrderStatus.ACCEPTED, actor, saved.getStatusNote());
            return toOrderResponse(saved);
        }

        if (next == OrderStatus.PRESCRIPTION_VERIFIED || next == OrderStatus.CONFIRMED) {
            if (order.getPrescription() != null && order.getPrescription().getStatus() != PrescriptionStatus.APPROVED) {
                order.getPrescription().setStatus(PrescriptionStatus.APPROVED);
                order.getPrescription().setVerifiedByName(actor);
                order.getPrescription().setVerifiedAt(LocalDateTime.now());
                prescriptionRepository.save(order.getPrescription());
            }
            return toOrderResponse(commitAndMoveStatus(order, next,
                    req.getNote() != null ? req.getNote() : "Prescription verified & stock committed",
                    actor));
        }

        if (next == OrderStatus.PREPARING && order.getInvoice() == null) {
            if (order.isRequiresPrescription() && (order.getPrescription() == null
                    || order.getPrescription().getStatus() != PrescriptionStatus.APPROVED)) {
                throw new IllegalStateException("Verify prescription before preparing this order");
            }
            return toOrderResponse(commitAndMoveStatus(order, OrderStatus.PREPARING, req.getNote(), actor));
        }

        OrderStatus prev = order.getStatus();
        order.setStatus(next);
        order.setStatusNote(req.getNote() != null && !req.getNote().isBlank()
                ? req.getNote().trim() : next.name().replace('_', ' '));
        if (next == OrderStatus.DELIVERED) {
            order.setDeliveredAt(LocalDateTime.now());
            if ("PENDING".equalsIgnoreCase(order.getPaymentStatus())) {
                order.setPaymentStatus("PAID");
            }
        }
        CustomerOrder saved = orderRepository.save(order);
        recordHistory(saved, prev, next, actor, saved.getStatusNote());
        eventPublisher.notifyOrderStatus(saved, "Order " + next.name().replace('_', ' '), saved.getStatusNote());
        return toOrderResponse(saved);
    }

    private CustomerOrder commitAndMoveStatus(CustomerOrder order, OrderStatus targetStatus, String note, String actor) {
        OrderStatus prev = order.getStatus();
        Pharmacy pharmacy = order.getPharmacy();
        List<StockReservation> reservations = reservationRepository.findByOrderId(order.getId());

        // Avoid duplicate invoice & duplicate stock deduction
        if (order.getInvoice() == null) {
            Invoice invoice = new Invoice();
            invoice.setPharmacy(pharmacy);
            invoice.setOrderSource("QUICKMED");
            long nextInv = 1001 + invoiceRepository.countByPharmacyId(pharmacy.getId());
            String invSuffix = UUID.randomUUID().toString().substring(0, 3).toUpperCase();
            invoice.setInvoiceNumber("INV-" + pharmacy.getPharmacyCode() + "-" + LocalDate.now().getYear() + "-" + nextInv + "-" + invSuffix);
            invoice.setDate(LocalDateTime.now());
            invoice.setCustomerName(order.getRecipientName());
            invoice.setCustomerPhone(order.getRecipientPhone());
            invoice.setDoctorName(order.getPrescription() != null && order.getPrescription().getDoctorName() != null
                    ? order.getPrescription().getDoctorName() : "QuickMed Online");
            invoice.setPaymentMode(order.getPaymentMode());
            invoice.setDiscountPercent(BigDecimal.ZERO);
            invoice.setGrossTotal(order.getSubtotal());
            invoice.setDiscountAmount(BigDecimal.ZERO);
            invoice.setTotalGst(order.getGstAmount());
            invoice.setNetPayable(order.getTotalAmount());

            for (CustomerOrderItem oi : order.getItems()) {
                InvoiceItem ii = new InvoiceItem();
                ii.setInvoice(invoice);
                ii.setMedicineId(oi.getMedicineId());
                ii.setName(oi.getMedicineName());
                ii.setBatchNumber(oi.getBatchNumber());
                ii.setQty(oi.getQuantity());
                ii.setMrp(oi.getUnitMrp());
                ii.setGstRate(oi.getGstRate());
                invoice.getItems().add(ii);
            }
            Invoice savedInvoice = invoiceRepository.save(invoice);
            order.setInvoice(savedInvoice);

            for (StockReservation res : reservations) {
                if (!"RESERVED".equalsIgnoreCase(res.getStatus())) continue;
                Medicine med = medicineRepository.findByIdForUpdate(res.getMedicine().getId()).orElse(null);
                if (med != null) {
                    med.setStock(Math.max(0, med.getStock() - res.getQuantity()));
                    medicineRepository.save(med);
                }
                if (res.getBatch() != null) {
                    Batch b = batchRepository.findById(res.getBatch().getId()).orElse(null);
                    if (b != null) {
                        b.setQuantity(Math.max(0, b.getQuantity() - res.getQuantity()));
                        batchRepository.save(b);
                    }
                }
                res.setStatus("COMMITTED");
                reservationRepository.save(res);

                InventoryMovement mv = new InventoryMovement();
                mv.setPharmacy(pharmacy);
                mv.setMedicine(res.getMedicine());
                mv.setBatchNumber(res.getBatchNumber());
                mv.setMovementType("ONLINE_ORDER_SALE");
                mv.setQuantityChange(-res.getQuantity());
                mv.setReason("QuickMed Order " + order.getOrderNumber() + " -> " + savedInvoice.getInvoiceNumber());
                mv.setPerformedBy(actor);
                movementRepository.save(mv);
            }
        }

        order.setStatus(targetStatus);
        order.setStatusNote(note != null && !note.isBlank() ? note.trim() : targetStatus.name().replace('_', ' '));
        CustomerOrder saved = orderRepository.save(order);
        recordHistory(saved, prev, targetStatus, actor, saved.getStatusNote());
        eventPublisher.notifyOrderStatus(saved, "Order " + targetStatus.name().replace('_', ' '), saved.getStatusNote());
        return saved;
    }

    private CustomerOrder rejectOrCancelOrder(CustomerOrder order, OrderStatus targetStatus, String note, String actor) {
        OrderStatus prev = order.getStatus();
        List<StockReservation> reservations = reservationRepository.findByOrderId(order.getId());
        for (StockReservation res : reservations) {
            if ("RESERVED".equalsIgnoreCase(res.getStatus())) {
                res.setStatus("RELEASED");
                reservationRepository.save(res);

                InventoryMovement mv = new InventoryMovement();
                mv.setPharmacy(order.getPharmacy());
                mv.setMedicine(res.getMedicine());
                mv.setBatchNumber(res.getBatchNumber());
                mv.setMovementType("ONLINE_RELEASE");
                mv.setQuantityChange(0);
                mv.setReason("QuickMed Order " + order.getOrderNumber() + " " + targetStatus + " (reservation released)");
                mv.setPerformedBy(actor);
                movementRepository.save(mv);
            } else if ("COMMITTED".equalsIgnoreCase(res.getStatus())) {
                Medicine med = medicineRepository.findByIdForUpdate(res.getMedicine().getId()).orElse(null);
                if (med != null) {
                    med.setStock(med.getStock() + res.getQuantity());
                    medicineRepository.save(med);
                }
                if (res.getBatch() != null) {
                    Batch b = batchRepository.findById(res.getBatch().getId()).orElse(null);
                    if (b != null) {
                        b.setQuantity(b.getQuantity() + res.getQuantity());
                        batchRepository.save(b);
                    }
                }
                res.setStatus("RELEASED");
                reservationRepository.save(res);

                InventoryMovement mv = new InventoryMovement();
                mv.setPharmacy(order.getPharmacy());
                mv.setMedicine(res.getMedicine());
                mv.setBatchNumber(res.getBatchNumber());
                mv.setMovementType("RETURN");
                mv.setQuantityChange(res.getQuantity());
                mv.setReason("QuickMed Order " + order.getOrderNumber() + " " + targetStatus + " (stock restored)");
                mv.setPerformedBy(actor);
                movementRepository.save(mv);
            }
        }

        // Initiate automatic refund if order was paid online
        if ("PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            String refundRef = paymentService.createRefundReference();
            order.setPaymentStatus("REFUNDED");
            order.setRefundStatus("INITIATED");
            order.setRefundReference(refundRef);
            order.setRefundedAmount(order.getTotalAmount());
            paymentRepository.findByOrderIdOrderByCreatedAtDesc(order.getId()).stream().findFirst().ifPresent(tx -> {
                tx.setStatus("REFUNDED");
                tx.setRefundReference(refundRef);
                tx.setRefundedAmount(order.getTotalAmount());
                paymentRepository.save(tx);
            });
        }

        order.setStatus(targetStatus);
        order.setStatusNote(note != null && !note.isBlank() ? note.trim() : targetStatus.name());
        CustomerOrder saved = orderRepository.save(order);
        recordHistory(saved, prev, targetStatus, actor, saved.getStatusNote());
        eventPublisher.notifyOrderStatus(saved, "Order " + targetStatus.name().replace('_', ' '), saved.getStatusNote());
        return saved;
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

    private List<OrderStatusHistoryResponse> mapHistory(Long orderId) {
        return historyRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream().map(h -> {
            OrderStatusHistoryResponse dto = new OrderStatusHistoryResponse();
            dto.setId(h.getId());
            dto.setFromStatus(h.getFromStatus());
            dto.setToStatus(h.getToStatus());
            dto.setChangedBy(h.getChangedBy());
            dto.setNote(h.getNote());
            dto.setCreatedAt(h.getCreatedAt());
            return dto;
        }).toList();
    }

    // ==================== MAPPERS ====================

    private CartResponse toCartResponse(Cart cart) {
        CartResponse res = new CartResponse();
        if (cart == null || cart.getItems().isEmpty()) {
            res.setItems(List.of());
            res.setTotalItems(0);
            res.setRequiresPrescription(false);
            res.setSubtotal(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            res.setGstAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            res.setDeliveryFee(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            res.setTotalAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
            return res;
        }
        if (cart.getPharmacy() != null) {
            res.setPharmacyId(cart.getPharmacy().getId());
            res.setPharmacyName(cart.getPharmacy().getName());
            res.setPharmacyCode(cart.getPharmacy().getPharmacyCode());
            res.setPharmacyAddress(cart.getPharmacy().getAddress());
        }
        List<CartResponse.Item> items = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal gst = BigDecimal.ZERO;
        int totalQty = 0;
        boolean needsRx = false;

        for (CartItem ci : cart.getItems()) {
            Medicine m = ci.getMedicine();
            CartResponse.Item dto = new CartResponse.Item();
            dto.setItemId(ci.getId());
            dto.setMedicineId(m.getId());
            dto.setName(m.getName());
            dto.setGenericName(m.getGenericName());
            dto.setPackSize(m.getPackSize());
            dto.setSchedule(m.getSchedule());
            boolean rxReq = QuickMedCatalogService.requiresPrescription(m.getSchedule());
            dto.setRequiresPrescription(rxReq);
            if (rxReq) needsRx = true;
            dto.setUnitMrp(m.getMrp());
            dto.setGstRate(m.getGstRate());
            dto.setQuantity(ci.getQuantity());
            dto.setAvailableStock(catalogService.computeAvailableOnlineStock(m));
            BigDecimal lineTotal = m.getMrp().multiply(BigDecimal.valueOf(ci.getQuantity())).setScale(2, RoundingMode.HALF_UP);
            dto.setLineTotal(lineTotal);
            items.add(dto);

            subtotal = subtotal.add(lineTotal);
            BigDecimal gstDivisor = BigDecimal.ONE.add(
                    BigDecimal.valueOf(m.getGstRate()).divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP));
            BigDecimal base = lineTotal.divide(gstDivisor, 2, RoundingMode.HALF_UP);
            gst = gst.add(lineTotal.subtract(base));
            totalQty += ci.getQuantity();
        }
        BigDecimal delivery = subtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0 ? BigDecimal.ZERO : DELIVERY_FEE;
        res.setItems(items);
        res.setTotalItems(totalQty);
        res.setRequiresPrescription(needsRx);
        res.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        res.setGstAmount(gst.setScale(2, RoundingMode.HALF_UP));
        res.setDeliveryFee(delivery.setScale(2, RoundingMode.HALF_UP));
        res.setTotalAmount(subtotal.add(delivery).setScale(2, RoundingMode.HALF_UP));
        return res;
    }

    private PrescriptionResponse toPrescriptionResponse(Prescription rx) {
        PrescriptionResponse dto = new PrescriptionResponse();
        dto.setId(rx.getId());
        dto.setCustomerId(rx.getCustomer() != null ? rx.getCustomer().getId() : null);
        if (rx.getPharmacy() != null) {
            dto.setPharmacyId(rx.getPharmacy().getId());
            dto.setPharmacyName(rx.getPharmacy().getName());
        }
        dto.setOriginalFilename(rx.getOriginalFilename());
        dto.setContentType(rx.getContentType());
        dto.setFileSize(rx.getFileSize());
        dto.setDoctorName(rx.getDoctorName());
        dto.setPatientNotes(rx.getPatientNotes());
        dto.setStatus(rx.getStatus());
        dto.setVerifiedByName(rx.getVerifiedByName());
        dto.setVerificationNotes(rx.getVerificationNotes());
        dto.setVerifiedAt(rx.getVerifiedAt());
        dto.setUploadedAt(rx.getUploadedAt());
        dto.setDownloadUrl("/api/v1/quickmed/prescriptions/" + rx.getId() + "/file");
        return dto;
    }

    private CustomerOrderResponse toOrderResponse(CustomerOrder order) {
        CustomerOrderResponse dto = new CustomerOrderResponse();
        dto.setId(order.getId());
        dto.setOrderNumber(order.getOrderNumber());
        dto.setStatus(order.getStatus());
        dto.setStatusNote(order.getStatusNote());
        dto.setRequiresPrescription(order.isRequiresPrescription());
        if (order.getPrescription() != null) {
            dto.setPrescriptionId(order.getPrescription().getId());
            dto.setPrescriptionStatus(order.getPrescription().getStatus());
        }
        if (order.getInvoice() != null) {
            dto.setInvoiceNumber(order.getInvoice().getInvoiceNumber());
        }
        if (order.getPharmacy() != null) {
            dto.setPharmacyId(order.getPharmacy().getId());
            dto.setPharmacyCode(order.getPharmacy().getPharmacyCode());
            dto.setPharmacyName(order.getPharmacy().getName());
            dto.setPharmacyAddress(order.getPharmacy().getAddress());
            dto.setPharmacyPhone(order.getPharmacy().getPhone());
        }
        dto.setPaymentMode(order.getPaymentMode());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setPaymentReference(order.getPaymentReference());
        dto.setPaymentFailureReason(order.getPaymentFailureReason());
        dto.setRefundStatus(order.getRefundStatus());
        dto.setRefundReference(order.getRefundReference());
        dto.setRefundedAmount(order.getRefundedAmount());
        dto.setDistanceKm(order.getDistanceKm());
        dto.setRoadDistanceKm(order.getRoadDistanceKm());
        dto.setEstimatedDeliveryMinutes(order.getEstimatedDeliveryMinutes());
        dto.setDeliveryAgentName(order.getDeliveryAgentName());
        dto.setDeliveryAgentPhone(order.getDeliveryAgentPhone());
        dto.setAcceptedAt(order.getAcceptedAt());
        dto.setDeliveredAt(order.getDeliveredAt());
        dto.setRecipientName(order.getRecipientName());
        dto.setRecipientPhone(order.getRecipientPhone());
        dto.setDeliveryAddress(order.getDeliveryAddress());
        dto.setDeliveryCity(order.getDeliveryCity());
        dto.setDeliveryPostalCode(order.getDeliveryPostalCode());
        dto.setOrderNotes(order.getOrderNotes());
        dto.setSubtotal(order.getSubtotal());
        dto.setGstAmount(order.getGstAmount());
        dto.setDeliveryFee(order.getDeliveryFee());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setUpdatedAt(order.getUpdatedAt());

        List<CustomerOrderResponse.Item> items = order.getItems().stream().map(oi -> {
            CustomerOrderResponse.Item item = new CustomerOrderResponse.Item();
            item.setMedicineId(oi.getMedicineId());
            item.setMedicineName(oi.getMedicineName());
            item.setGenericName(oi.getGenericName());
            item.setPackSize(oi.getPackSize());
            item.setSchedule(oi.getSchedule());
            item.setBatchNumber(oi.getBatchNumber());
            item.setQuantity(oi.getQuantity());
            item.setUnitMrp(oi.getUnitMrp());
            item.setGstRate(oi.getGstRate());
            item.setLineTotal(oi.getLineTotal());
            return item;
        }).toList();
        dto.setItems(items);
        return dto;
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) return "prescription.jpg";
        return Paths.get(name).getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");
    }

    private String extractExtension(String filename, String contentType) {
        int idx = filename.lastIndexOf('.');
        if (idx > 0 && idx < filename.length() - 1) {
            return filename.substring(idx).toLowerCase();
        }
        return switch (contentType) {
            case "application/pdf" -> ".pdf";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }
}
