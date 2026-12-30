package com.medipos.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.medipos.backend.model.*;
import com.medipos.backend.repository.*;
import com.medipos.backend.service.PaymentService;
import com.medipos.backend.service.QuickMedCatalogService;
import com.medipos.backend.service.RoutingService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class Phase5And6Tests {

    @Mock
    private PharmacyRepository pharmacyRepository;
    @Mock
    private MedicineRepository medicineRepository;
    @Mock
    private BatchRepository batchRepository;
    @Mock
    private StockReservationRepository reservationRepository;
    @Mock
    private CategoryRepository categoryRepository;

    @Test
    void haversineCalculatesAccurateDistance() {
        // Indiranagar (12.9716, 77.5946) -> Koramangala (~4.2 km)
        double distNear = RoutingService.haversineKm(12.9716, 77.5946, 12.9352, 77.6245);
        assertTrue(distNear > 4.0 && distNear < 6.0, "Expected ~5.1 km, got " + distNear);

        // Indiranagar -> Electronic City (~16 km, outside 6 km radius)
        double distFar = RoutingService.haversineKm(12.9716, 77.5946, 12.8399, 77.6770);
        assertTrue(distFar > 6.0, "Expected > 6 km, got " + distFar);
    }

    @Test
    void discoveryRespects6KmRadiusAndExcludesOfflineAndInsufficientStock() {
        RoutingService routingService = new RoutingService(false, "http://invalid", new ObjectMapper());
        QuickMedCatalogService catalog = new QuickMedCatalogService(
                pharmacyRepository, medicineRepository, batchRepository,
                reservationRepository, categoryRepository, routingService
        );

        Pharmacy nearOnline = makePharmacy(1L, "PHM-NEAR", "Near Care Pharmacy", 12.9750, 77.5980, true, true, LicenseVerificationStatus.VERIFIED);
        Pharmacy farOnline = makePharmacy(2L, "PHM-FAR", "Far Away Pharmacy", 12.8399, 77.6770, true, true, LicenseVerificationStatus.VERIFIED);

        Medicine nearDolo = makeMedicine(10L, nearOnline, "Dolo 650", "Paracetamol 650mg", new BigDecimal("33.75"), 5);
        Medicine farDolo = makeMedicine(20L, farOnline, "Dolo 650", "Paracetamol 650mg", new BigDecimal("30.00"), 100);

        when(medicineRepository.findPublicMedicines(null, "Dolo", null, null))
                .thenReturn(List.of(nearDolo, farDolo));
        when(medicineRepository.findPublicMedicines(null, null, null, null))
                .thenReturn(List.of(nearDolo, farDolo));
        when(batchRepository.findByMedicineIdOrderByExpiryDateAsc(10L)).thenReturn(List.of());
        when(batchRepository.findByMedicineIdOrderByExpiryDateAsc(20L)).thenReturn(List.of());
        when(reservationRepository.sumActiveReservedByMedicineId(10L)).thenReturn(2); // only 3 left
        when(reservationRepository.sumActiveReservedByMedicineId(20L)).thenReturn(0);

        // Request qty=2: nearOnline has 3 available (eligible), farOnline excluded (>6 km)
        var ok = catalog.discoverMedicines("Dolo", null, null, null, true, 2, 6.0, null, null, "smart", 12.9716, 77.5946, 0, 10);
        assertEquals(1, ok.getResults().getTotalElements());
        assertEquals("Near Care Pharmacy", ok.getResults().getContent().get(0).getPharmacyName());
        assertEquals(3, ok.getResults().getContent().get(0).getAvailableStock());
        assertEquals("HAVERSINE_ESTIMATED", ok.getResults().getContent().get(0).getDistanceSource());
        assertTrue(ok.getResults().getContent().get(0).getRoadDistanceKm() >= ok.getResults().getContent().get(0).getDistanceKm());
        assertTrue(ok.getResults().getContent().get(0).getEstimatedDeliveryMinutes() >= 15);

        // Request qty=10: nearOnline insufficient (3 < 10), farOnline outside 6km -> 0 primary, 1+ alternatives!
        var none = catalog.discoverMedicines("Dolo", null, null, null, true, 10, 6.0, null, null, "smart", 12.9716, 77.5946, 0, 10);
        assertEquals(0, none.getResults().getTotalElements());
        assertFalse(none.getAlternatives().isEmpty());
        assertTrue(none.getMessage().contains("alternatives"));
    }

    @Test
    void nearbyPharmaciesEnforcesMax6KmCapEvenIfCallerAsksHigher() {
        RoutingService routingService = new RoutingService(false, "http://invalid", new ObjectMapper());
        QuickMedCatalogService catalog = new QuickMedCatalogService(
                pharmacyRepository, medicineRepository, batchRepository,
                reservationRepository, categoryRepository, routingService
        );

        Pharmacy near = makePharmacy(1L, "PHM-1", "Store Near", 12.9800, 77.6000, true, true, LicenseVerificationStatus.VERIFIED);
        Pharmacy far = makePharmacy(2L, "PHM-2", "Store Far", 12.8399, 77.6770, true, true, LicenseVerificationStatus.VERIFIED);

        when(pharmacyRepository.findByActiveTrueAndOnlineAvailableTrueAndLicenseVerificationStatus(LicenseVerificationStatus.VERIFIED))
                .thenReturn(List.of(near, far));

        // Caller asks radiusKm=50, service still caps eligibility strictly at 6 km
        var page = catalog.findNearbyPharmacies(12.9716, 77.5946, 50.0, null, null, 0, 12);
        assertEquals(1, page.getTotalElements());
        assertEquals("Store Near", page.getContent().get(0).getName());
        assertTrue(page.getContent().get(0).getWithinDeliveryRadius());
    }

    @Test
    void paymentServiceVerifiesValidHmacAndRejectsTamperedSignature() {
        PaymentService ps = new PaymentService("TestSecretKey2026!", true);
        String gwOrder = ps.createGatewayOrderId();
        String gwPay = "pay_1234567890";
        String validSig = ps.computeSignature(gwOrder, gwPay);

        assertTrue(ps.verifySignature(gwOrder, gwPay, validSig));
        assertFalse(ps.verifySignature(gwOrder, gwPay, validSig.substring(0, 10) + "0000"));
        assertFalse(ps.verifySignature(gwOrder, "pay_tampered", validSig));
        assertFalse(ps.verifySignature(gwOrder, gwPay, ""));
    }

    private Pharmacy makePharmacy(Long id, String code, String name, double lat, double lng,
                                  boolean active, boolean online, LicenseVerificationStatus status) {
        Pharmacy p = new Pharmacy();
        p.setId(id);
        p.setPharmacyCode(code);
        p.setName(name);
        p.setAddress("Test Address");
        p.setCity("Bengaluru");
        p.setPhone("+91 90000 00000");
        p.setLatitude(lat);
        p.setLongitude(lng);
        p.setActive(active);
        p.setOnlineAvailable(online);
        p.setLicenseVerificationStatus(status);
        return p;
    }

    private Medicine makeMedicine(Long id, Pharmacy pharmacy, String name, String generic, BigDecimal mrp, int stock) {
        Medicine m = new Medicine();
        m.setId(id);
        m.setPharmacy(pharmacy);
        m.setName(name);
        m.setGenericName(generic);
        m.setSchedule("OTC");
        m.setBatchNumber("B1");
        m.setMrp(mrp);
        m.setPurchasePrice(mrp.multiply(new BigDecimal("0.7")));
        m.setGstRate(12);
        m.setStock(stock);
        m.setReorderLevel(10);
        m.setExpiryDate(LocalDate.now().plusMonths(12));
        return m;
    }
}
