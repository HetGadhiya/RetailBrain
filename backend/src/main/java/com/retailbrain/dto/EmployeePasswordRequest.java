package com.retailbrain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmployeePasswordRequest(

        @NotBlank(message = "New password is required")
        @Size(
                min = 15,
                max = 72,
                message = "Password must contain 15 to 72 characters"
        )
        String newPassword

) {

    @Override
    public String toString() {
        return "EmployeePasswordRequest[redacted]";
    }
}