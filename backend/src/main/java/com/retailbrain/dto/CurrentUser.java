package com.retailbrain.dto;

import com.retailbrain.entity.AppUser;

public record CurrentUser(

        String userId,
        String fullName,
        String email,
        String role,
        String organizationId,
        String storeId

) {

    public static CurrentUser from(AppUser user) {

        return new CurrentUser(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name(),
                user.getOrganization().getOrganizationId(),
                user.getStore() == null
                        ? null
                        : user.getStore().getStoreId()
        );
    }
}