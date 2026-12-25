package com.retailbrain.dto;

public record LoginResponse(

        String accessToken,

        String tokenType,

        long expiresIn,

        String userId,

        String fullName,

        String email,

        String role,

        String organizationId,

        String storeId

) {
}