package com.retailbrain.dto;

import com.retailbrain.entity.AppUser;
import com.retailbrain.entity.Store;

import java.time.Instant;

public record EmployeeResponse(

        String userId,

        String fullName,

        String email,

        String phone,

        String role,

        String organizationId,

        String storeId,

        String storeName,

        boolean active,

        Instant createdAt,

        Instant updatedAt,

        Instant lastLogin

) {

    // Convert AppUser entity into EmployeeResponse DTO
    public static EmployeeResponse from(AppUser user) {

        Store store = user.getStore();

        return new EmployeeResponse(

                user.getUserId(),

                user.getFullName(),

                user.getEmail(),

                user.getPhone(),

                user.getRole().name(),

                user.getOrganization().getOrganizationId(),

                store == null
                        ? null
                        : store.getStoreId(),

                store == null
                        ? null
                        : store.getName(),

                user.isActive(),

                user.getCreatedAt(),

                user.getUpdatedAt(),

                user.getLastLogin()
        );
    }
}