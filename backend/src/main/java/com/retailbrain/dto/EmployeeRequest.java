package com.retailbrain.dto;

import com.retailbrain.entity.Role;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmployeeRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100)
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

        @NotBlank(message = "Password is required")
        @Size(
            min = 15,
            max = 72,
            message = "Password must contain 15 to 72 characters"
        )
        String password,

        @NotNull(message = "Role is required")
        Role role,

        @NotBlank(message = "Store ID is required")
        String storeId

) {
    @Override
    public String toString() {
        return "EmployeeRequest[redacted]";
    }
}