import axios from "axios";

// Only use this client with your own backend.
export default axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  withCredentials: true,
  timeout: 12000,
  headers: { "X-RetailBrain": "1" },
});
