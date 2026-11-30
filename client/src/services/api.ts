import axios from "axios";

// Backend API base URL
export const API_BASE_URL = "http://192.168.137.1:5000/api";

// Axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export default api;
