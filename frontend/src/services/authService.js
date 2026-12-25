import api from "../api/axiosInstance";

// Tokens stay in memory. The browser manages the HttpOnly cookie.
let token, pending;
function exclusive(task) {
  return navigator.locks
    ? navigator.locks.request("retailbrain-auth", task)
    : task();
}

export async function profile() {
  if (!token) throw new Error("No current session");
  const { data } = await api.get("/auth/me", {
    headers: { Authorization: "Bearer " + token },
  });
  return data;
}

async function start(route, credentials) {
  const { data } = await api.post(route, credentials);
  if (!data.accessToken || !(data.expiresIn > 0))
    throw new Error("Invalid login response");
  token = data.accessToken;
  const user = await profile();
  return {
    user,
    renewAt: Date.now() + Math.max(1, data.expiresIn - 45) * 1000,
  };
}

export function login(credentials) {
  return exclusive(() => start("/auth/login", credentials));
}

// React StrictMode may run the startup effect twice. Share a single refresh.
export function refresh() {
  if (!pending) {
    pending = exclusive(() => start("/auth/refresh")).finally(() => {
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
  if (!token) throw new Error("No current session");
  const { data } = await api.get("/admin/dashboard", {
    signal,
    headers: { Authorization: "Bearer " + token },
  });
  return data;
}
