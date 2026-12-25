package com.retailbrain.config;

import com.retailbrain.entity.AppUser;
import com.retailbrain.entity.Organization;
import com.retailbrain.entity.Role;

import com.retailbrain.repository.AppUserRepository;
import com.retailbrain.repository.OrganizationRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Component
@Profile("bootstrap-admin")
public class AdminInitializer implements CommandLineRunner {

    private final AppUserRepository appUserRepository;

    private final OrganizationRepository organizationRepository;

    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_PASSWORD:}")
    private String adminPassword;

    public AdminInitializer(
            AppUserRepository appUserRepository,
            OrganizationRepository organizationRepository,
            PasswordEncoder passwordEncoder) {

        this.appUserRepository = appUserRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {

        String organizationId = "ORG001";
        String email = "admin@retailbrain.com";

        // Step 1: Find organization
        Organization organization = organizationRepository
                .findById(organizationId)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Organization ORG001 not found"
                        )
                );

        // Step 2: Check whether an owner already exists
        long ownerCount = appUserRepository
                .countByOrganization_OrganizationIdAndRole(
                        organizationId,
                        Role.OWNER
                );

        if (ownerCount > 0) {

            System.out.println("Admin already exists.");
            return;
        }

        // Step 3: Prevent duplicate email
        boolean emailExists = appUserRepository
                .existsByOrganization_OrganizationIdAndEmailIgnoreCase(
                        organizationId,
                        email
                );

        if (emailExists) {
            throw new IllegalStateException(
                    "Admin email is already registered"
            );
        }

        // Step 4: Validate password
        if (adminPassword.isBlank()
                || adminPassword.length() < 15
                || adminPassword.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new IllegalStateException(
                    "Use an admin password of at least 15 characters "
                    + "and at most 72 UTF-8 bytes"
            );
        }

        // Step 5: Create admin object
        AppUser admin = new AppUser();

        admin.setUserId(UUID.randomUUID().toString());

        admin.setFullName("RetailBrain Admin");

        admin.setEmail(email);

        admin.setRole(Role.OWNER);

        admin.setActive(true);

        admin.setOrganization(organization);

        admin.setStore(null);

        // Step 6: Hash password
        admin.setPasswordHash(
                passwordEncoder.encode(adminPassword)
        );

        // Step 7: Save admin
        appUserRepository.saveAndFlush(admin);

        System.out.println("Admin account created successfully.");
    }
}