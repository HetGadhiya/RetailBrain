package com.retailbrain.controller;

import com.retailbrain.dto.EmployeeRequest;
import com.retailbrain.dto.EmployeeResponse;
import com.retailbrain.dto.EmployeeUpdateRequest;
import com.retailbrain.dto.EmployeeStatusRequest;
import com.retailbrain.dto.EmployeePasswordRequest;

import com.retailbrain.service.EmployeeService;

import jakarta.validation.Valid;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/api/admin/employees")
@PreAuthorize("hasRole('OWNER')")
public class EmployeeController {

    private final EmployeeService employeeService;


    // Constructor Dependency Injection
    public EmployeeController(
            EmployeeService employeeService) {

        this.employeeService = employeeService;
    }


    // ==========================================
    // 1. CREATE EMPLOYEE
    // ==========================================

    @PostMapping
    public ResponseEntity<EmployeeResponse> createEmployee(
            @Valid @RequestBody EmployeeRequest request) {

        EmployeeResponse response =
                employeeService.createEmployee(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    // ==========================================
    // 2. GET ALL EMPLOYEES
    // ==========================================

    @GetMapping
    public ResponseEntity<List<EmployeeResponse>>
    getAllEmployees() {

        List<EmployeeResponse> employees =
                employeeService.getAllEmployees();

        return ResponseEntity.ok(employees);
    }


    // ==========================================
    // 3. GET EMPLOYEE BY ID
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<EmployeeResponse> getEmployeeById(
            @PathVariable("id") String id) {

        EmployeeResponse employee =
                employeeService.getEmployeeById(id);

        return ResponseEntity.ok(employee);
    }


    // ==========================================
    // 4. UPDATE EMPLOYEE
    // ==========================================

    @PutMapping("/{id}")
    public ResponseEntity<EmployeeResponse> updateEmployee(
            @PathVariable("id") String id,
            @Valid @RequestBody EmployeeUpdateRequest request) {

        EmployeeResponse response =
                employeeService.updateEmployee(id, request);

        return ResponseEntity.ok(response);
    }


    // ==========================================
    // 5. ACTIVATE / DEACTIVATE EMPLOYEE
    // ==========================================

    @PatchMapping("/{id}/status")
    public ResponseEntity<EmployeeResponse>
    updateEmployeeStatus(
            @PathVariable("id") String id,
            @Valid @RequestBody EmployeeStatusRequest request) {

        EmployeeResponse response =
                employeeService.updateEmployeeStatus(
                        id,
                        request.active()
                );

        return ResponseEntity.ok(response);
    }


    // ==========================================
    // 6. RESET EMPLOYEE PASSWORD
    // ==========================================

    @PatchMapping("/{id}/password")
    public ResponseEntity<Map<String, String>>
    resetEmployeePassword(
            @PathVariable("id") String id,
            @Valid @RequestBody EmployeePasswordRequest request) {

        employeeService.resetEmployeePassword(
                id,
                request.newPassword()
        );

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Employee password reset successfully"
                )
        );
    }
}