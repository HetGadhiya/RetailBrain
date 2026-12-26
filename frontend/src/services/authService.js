import api from "../api/axiosInstance";

let token, pending;

function exclusive(task) {
    return navigator.locks
        ? navigator.locks.request("retailbrain-auth", task)
        : task();
}

export function getAuthHeaders() {
    if (!token) {
        throw new Error("Session expired");
    }

    return {
        Authorization: `Bearer ${token}`
    };
}

export async function profile() {
    const { data } = await api.get("/auth/me", {
        headers: getAuthHeaders()
    });

    return data;
}

async function start(route, credentials) {

    const { data } = await api.post(route, credentials);

    if (!data.accessToken || !(data.expiresIn > 0)) {
        throw new Error("Invalid login response");
    }

    token = data.accessToken;

    const user = await profile();

    return {
        user,
        renewAt: Date.now() +
            Math.max(1, data.expiresIn - 45) * 1000
    };
}

export function login(credentials) {
    return exclusive(() =>
        start("/auth/login", credentials)
    );
}

export function refresh() {

    if (!pending) {
        pending = exclusive(() =>
            start("/auth/refresh")
        ).finally(() => {
            pending = null;
        });
    }

    return pending;
}

export function clearAccess() {
    token = null;
}

export function logout() {
    return exclusive(async () => {
        await api.post("/auth/logout");
        clearAccess();
    });
}

export async function loadDashboard(signal) {

    const { data } = await api.get("/admin/dashboard", {
        headers: getAuthHeaders(),
        signal
    });

    return data;
}