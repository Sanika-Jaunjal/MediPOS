package com.medipos.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SupplierRequest {

    @NotBlank(message = "Supplier name is required")
    @Size(max = 150)
    private String name;

    @NotBlank(message = "Contact person is required")
    @Size(max = 100)
    private String contactPerson;

    @NotBlank(message = "Phone number is required")
    @Size(max = 25)
    private String phone;

    @Email(message = "Please enter a valid email address")
    @Size(max = 120)
    private String email;

    @Size(max = 100)
    private String city;

    @NotBlank(message = "GSTIN is required")
    @Size(max = 20)
    private String gstin;

    @NotBlank(message = "Drug license number is required")
    @Size(max = 50)
    private String drugLicense;

    private String paymentTerms = "Net 30 Days";
    private Double rating = 4.5;
    private String status = "Active";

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

    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
