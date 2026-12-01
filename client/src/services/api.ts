import axios from "axios";

// Production backend API URL
export const API_BASE_URL = "https://mj-application-system.onrender.com/api";

// Axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export default api;
