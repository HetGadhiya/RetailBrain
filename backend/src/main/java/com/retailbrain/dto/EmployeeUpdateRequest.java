package com.retailbrain.dto;

import com.retailbrain.entity.Role;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmployeeUpdateRequest(

        @NotBlank(message = "Full name is required")
        @Size(
            min = 2,
            max = 100,
            message = "Name must contain 2 to 100 characters"
        )
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email address")
        @Size(max = 254)
        String email,

        @NotBlank(message = "Phone number is required")
        @Pattern(
            regexp = "^[6-9][0-9]{9}$",
            message = "Enter a valid Indian mobile number"
        )
        String phone,

        @NotNull(message = "Role is required")
        Role role,

        @NotBlank(message = "Store ID is required")
        String storeId

) {
}