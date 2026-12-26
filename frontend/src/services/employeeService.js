import api from "../api/axiosInstance";
import { getAuthHeaders } from "./authService";

const URL = "/admin/employees";

const config = () => ({
    headers: getAuthHeaders()
});

const employeeUrl = id =>
    `${URL}/${encodeURIComponent(id)}`;

export async function getAllEmployees() {
    return (await api.get(URL, config())).data;
}

export async function getEmployeeById(id) {
    return (await api.get(
        employeeUrl(id), config()
    )).data;
}

export async function createEmployee(data) {
    return (await api.post(
        URL, data, config()
    )).data;
}

export async function updateEmployee(id, data) {
    return (await api.put(
        employeeUrl(id), data, config()
    )).data;
}

export async function updateEmployeeStatus(id, active) {
    return (await api.patch(
        `${employeeUrl(id)}/status`,
        { active },
        config()
    )).data;
}

export async function resetEmployeePassword(id, newPassword) {
    return (await api.patch(
        `${employeeUrl(id)}/password`,
        { newPassword },
        config()
    )).data;
}