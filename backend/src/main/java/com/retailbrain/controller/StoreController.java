package com.retailbrain.controller;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/stores")
@PreAuthorize("hasRole('OWNER')")
@Transactional
public class StoreController {

    private final JdbcTemplate db;

    public StoreController(JdbcTemplate db) {
        this.db = db;
    }

    public record Store(String id, String name) {}

    public record Name(String name) {}


    // Get organization from JWT

    private String organization(Jwt jwt) {

        String org = jwt.getClaimAsString("organizationId");

        if (org == null || org.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN
            );
        }

        return org;
    }


    // Validate store name

    private String validate(String org, Name body, String id) {

        String name = body.name() == null
                ? ""
                : body.name().strip();

        if (name.length() < 2 || name.length() > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST
            );
        }

        // Prevent concurrent duplicate creation
        db.queryForObject(
            "SELECT pg_advisory_xact_lock(hashtext(?))",
            (rs, row) -> true,
            org
        );

        Boolean taken = db.queryForObject("""
            SELECT EXISTS (
                SELECT 1 FROM stores
                WHERE organization_id = ?
                AND lower(name) = lower(?)
                AND store_id <> ?
            )
            """,
            Boolean.class,
            org,
            name,
            id
        );

        if (Boolean.TRUE.equals(taken)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT
            );
        }

        return name;
    }


    // Create store

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Store create(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Name body) {

        String org = organization(jwt);

        String id = "ST-" + UUID.randomUUID();

        String name = validate(org, body, id);

        db.update("""
            INSERT INTO stores(
                organization_id,
                store_id,
                name
            )
            VALUES (?, ?, ?)
            """,
            org,
            id,
            name
        );

        return new Store(id, name);
    }


    // Update store

    @PutMapping("/{id}")
    public Store rename(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable("id") String id,
            @RequestBody Name body) {

        String org = organization(jwt);

        String name = validate(org, body, id);

        int rows = db.update("""
            UPDATE stores
            SET name = ?
            WHERE organization_id = ?
            AND store_id = ?
            """,
            name,
            org,
            id
        );

        if (rows == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND
            );
        }

        return new Store(id, name);
    }


    // Assign or transfer employee

    @PatchMapping("/{id}/employees/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void assign(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable("id") String id,
            @PathVariable("userId") String userId) {

        String org = organization(jwt);

        int rows = db.update("""
            UPDATE app_users
            SET store_id = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE organization_id = ?
            AND user_id = ?
            AND role IN ('MANAGER', 'CASHIER')
            AND store_id IS DISTINCT FROM ?
            AND EXISTS (
                SELECT 1 FROM stores
                WHERE organization_id = ?
                AND store_id = ?
            )
            """,
            id,
            org,
            userId,
            id,
            org,
            id
        );

        if (rows == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND
            );
        }

        // Revoke existing employee sessions
        db.update("""
            UPDATE auth_sessions
            SET revoked_at = NOW()
            WHERE user_id = ?
            AND revoked_at IS NULL
            """,
            userId
        );
    }
}