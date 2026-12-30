package com.medipos.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "suppliers", indexes = {
    @Index(name = "idx_supplier_pharmacy", columnList = "pharmacy_id")
}, uniqueConstraints = {
    @UniqueConstraint(name = "uk_supplier_pharmacy_gstin", columnNames = {"pharmacy_id", "gstin"})
})
public class Supplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pharmacy_id")
    private Pharmacy pharmacy;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "contact_person", length = 100)
    private String contactPerson;

    @Column(length = 25)
    private String phone;

    @Column(length = 120)
    private String email;

    @Column(length = 100)
    private String city;

    @Column(length = 20)
    private String gstin;

    @Column(name = "drug_license", length = 50)
    private String drugLicense;

    @Column(name = "payment_terms", length = 50)
    private String paymentTerms;

    @Column(nullable = false, length = 20)
    private String status = "Active";

    @Column(nullable = false)
    private Double rating = 4.5;

    @Column(name = "total_orders", nullable = false)
    private Integer totalOrders = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Supplier() {}

    public Supplier(String name, String contactPerson, String phone, String email, String city,
                    String gstin, String drugLicense, String paymentTerms) {
        this.name = name;
        this.contactPerson = contactPerson;
        this.phone = phone;
        this.email = email;
        this.city = city;
        this.gstin = gstin;
        this.drugLicense = drugLicense;
        this.paymentTerms = paymentTerms;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Pharmacy getPharmacy() { return pharmacy; }
    public void setPharmacy(Pharmacy pharmacy) { this.pharmacy = pharmacy; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }

    public String getDrugLicense() { return drugLicense; }
    public void setDrugLicense(String drugLicense) { this.drugLicense = drugLicense; }

    public String getPaymentTerms() { return paymentTerms; }
    public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public Integer getTotalOrders() { return totalOrders; }
    public void setTotalOrders(Integer totalOrders) { this.totalOrders = totalOrders; }

    public LocalDateTime getCreatedAt() { return createdAt; }
}
