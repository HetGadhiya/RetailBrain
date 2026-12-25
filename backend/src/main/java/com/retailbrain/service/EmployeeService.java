package com.retailbrain.service;

import com.retailbrain.dto.EmployeeRequest;
import com.retailbrain.dto.EmployeeResponse;
import com.retailbrain.dto.EmployeeUpdateRequest;

import com.retailbrain.entity.AppUser;
import com.retailbrain.entity.Role;
import com.retailbrain.entity.Store;

import com.retailbrain.repository.AppUserRepository;
import com.retailbrain.repository.StoreRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.server.ResponseStatusException;

@Service
@Validated
@PreAuthorize("hasRole('OWNER')")
@Transactional
public class EmployeeService {

    private final AppUserRepository users;
    private final StoreRepository stores;
    private final PasswordEncoder passwords;
    private final JdbcTemplate db;

    // Constructor Dependency Injection
    public EmployeeService(
            AppUserRepository users,
            StoreRepository stores,
            PasswordEncoder passwords,
            JdbcTemplate db) {

        this.users = users;
        this.stores = stores;
        this.passwords = passwords;
        this.db = db;
    }


    // ==========================================
    // 1. CREATE EMPLOYEE
    // ==========================================

    public EmployeeResponse createEmployee(
            @NotNull @Valid EmployeeRequest request) {

        String org = ownerOrganization();

        Store store = assignedStore(
                org,
                request.storeId(),
                request.role()
        );

        String email = availableEmail(
                org,
                request.email(),
                null
        );

        AppUser employee = new AppUser();

        employee.setUserId(
                UUID.randomUUID().toString()
        );

        employee.setOrganization(
                store.getOrganization()
        );

        employee.setStore(store);

        employee.setRole(request.role());

        employee.setFullName(
                request.fullName().strip()
        );

        employee.setPhone(request.phone());

        employee.setEmail(email);

        employee.setPasswordHash(
                encodePassword(request.password())
        );

        employee.setActive(true);

        return save(employee);
    }


    // ==========================================
    // 2. GET ALL EMPLOYEES
    // ==========================================

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getAllEmployees() {

        return users
                .findByOrganization_OrganizationId(
                        ownerOrganization()
                )
                .stream()
                .filter(user -> isEmployee(user.getRole()))
                .map(EmployeeResponse::from)
                .toList();
    }


    // ==========================================
    // 3. GET EMPLOYEE BY ID
    // ==========================================

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(
            String userId) {

        AppUser employee = findEmployee(
                ownerOrganization(),
                userId
        );

        return EmployeeResponse.from(employee);
    }


    // ==========================================
    // 4. UPDATE EMPLOYEE
    // ==========================================

    public EmployeeResponse updateEmployee(
            String userId,
            @NotNull @Valid EmployeeUpdateRequest request) {

        String org = ownerOrganization();

        AppUser employee = findEmployee(org, userId);

        Store store = assignedStore(
                org,
                request.storeId(),
                request.role()
        );

        String email = availableEmail(
                org,
                request.email(),
                userId
        );

        String oldStoreId = employee.getStore() == null
                ? null
                : employee.getStore().getStoreId();

        boolean accessChanged =
                employee.getRole() != request.role()
                || !Objects.equals(
                        oldStoreId,
                        store.getStoreId()
                )
                || !email.equalsIgnoreCase(
                        employee.getEmail()
                );

        employee.setFullName(
                request.fullName().strip()
        );

        employee.setEmail(email);

        employee.setPhone(request.phone());

        employee.setRole(request.role());

        employee.setStore(store);

        EmployeeResponse result = save(employee);

        // Revoke sessions if access details change
        if (accessChanged) {
            revokeSessions(userId);
        }

        return result;
    }


    // ==========================================
    // 5. ACTIVATE / DEACTIVATE EMPLOYEE
    // ==========================================

    public EmployeeResponse updateEmployeeStatus(
            String userId,
            boolean active) {

        AppUser employee = findEmployee(
                ownerOrganization(),
                userId
        );

        employee.setActive(active);

        EmployeeResponse result = save(employee);

        // Revoke sessions when account is disabled
        if (!active) {
            revokeSessions(userId);
        }

        return result;
    }


    // ==========================================
    // 6. RESET EMPLOYEE PASSWORD
    // ==========================================

    public void resetEmployeePassword(
            String userId,
            String newPassword) {

        AppUser employee = findEmployee(
                ownerOrganization(),
                userId
        );

        employee.setPasswordHash(
                encodePassword(newPassword)
        );

        users.saveAndFlush(employee);

        revokeSessions(userId);
    }


    // ==========================================
    // 7. GET CURRENT OWNER ORGANIZATION
    // ==========================================

    private String ownerOrganization() {

        var auth = SecurityContextHolder
                .getContext()
                .getAuthentication();

        if (auth == null
                || !auth.isAuthenticated()
                || !(auth.getPrincipal() instanceof Jwt jwt)) {

            throw new AccessDeniedException(
                    "Owner login required"
            );
        }

        String org = jwt.getClaimAsString(
                "organizationId"
        );

        if (org == null
                || org.isBlank()
                || jwt.getSubject() == null) {

            throw new AccessDeniedException(
                    "Missing account information"
            );
        }

        users.findByUserIdAndOrganization_OrganizationId(
                        jwt.getSubject(),
                        org
                )
                .filter(AppUser::isActive)
                .filter(user -> user.getRole() == Role.OWNER)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Active owner required"
                        )
                );

        return org;
    }


    // ==========================================
    // 8. CHECK EMPLOYEE ROLE
    // ==========================================

    private boolean isEmployee(Role role) {

        return role == Role.MANAGER
                || role == Role.CASHIER;
    }


    // ==========================================
    // 9. FIND EMPLOYEE
    // ==========================================

    private AppUser findEmployee(
            String org,
            String userId) {

        return users
                .findByUserIdAndOrganization_OrganizationId(
                        userId,
                        org
                )
                .filter(user ->
                        isEmployee(user.getRole())
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Employee not found"
                        )
                );
    }


    // ==========================================
    // 10. VALIDATE STORE AND ROLE
    // ==========================================

    private Store assignedStore(
            String org,
            String storeId,
            Role role) {

        if (!isEmployee(role)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Choose MANAGER or CASHIER"
            );
        }

        return stores
                .findByStoreIdAndOrganization_OrganizationId(
                        storeId,
                        org
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Invalid store for this organization"
                        )
                );
    }


    // ==========================================
    // 11. CHECK DUPLICATE EMAIL
    // ==========================================

    private String availableEmail(
            String org,
            String input,
            String currentId) {

        String email = input
                .strip()
                .toLowerCase(Locale.ROOT);

        users.findByOrganization_OrganizationIdAndEmailIgnoreCase(
                        org,
                        email
                )
                .filter(user ->
                        !user.getUserId().equals(currentId)
                )
                .ifPresent(user -> {
                    throw duplicateEmail();
                });

        return email;
    }


    // ==========================================
    // 12. PASSWORD VALIDATION AND HASHING
    // ==========================================

    private String encodePassword(String password) {

        if (password == null
                || password.isBlank()
                || password.codePointCount(
                        0,
                        password.length()
                ) < 15
                || password.getBytes(
                        StandardCharsets.UTF_8
                ).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Use at least 15 characters and "
                            + "at most 72 UTF-8 bytes"
            );
        }

        return passwords.encode(password);
    }


    // ==========================================
    // 13. SAVE EMPLOYEE
    // ==========================================

    private EmployeeResponse save(AppUser employee) {

        try {

            return EmployeeResponse.from(
                    users.saveAndFlush(employee)
            );

        } catch (DataIntegrityViolationException ex) {

            if (ex.getMostSpecificCause()
                    instanceof SQLException sql
                    && "23505".equals(sql.getSQLState())
                    && sql.getMessage() != null
                    && sql.getMessage().contains("users_email")) {

                throw duplicateEmail();
            }

            throw ex;
        }
    }


    // ==========================================
    // 14. DUPLICATE EMAIL EXCEPTION
    // ==========================================

    private ResponseStatusException duplicateEmail() {

        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This email is already registered "
                        + "in your organization"
        );
    }


    // ==========================================
    // 15. REVOKE EMPLOYEE LOGIN SESSIONS
    // ==========================================

    private void revokeSessions(String userId) {

        db.update("""
                UPDATE public.auth_sessions
                SET revoked_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
                AND revoked_at IS NULL
                """,
                userId
        );
    }
}