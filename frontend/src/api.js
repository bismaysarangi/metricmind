import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "" : "https://metricmind-2e04.onrender.com")
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("metricmind-auth-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const registerUser = async (name, email, password) => {
  const response = await api.post("/auth/register", { name, email, password });
  return response.data;
};

export const loginUser = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
};

export const fetchCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post("/upload/", formData);
  return response.data;
};

export const listFiles = async () => {
  const response = await api.get("/upload/files");
  return response.data;
};

export const sendMessage = async (question, csvFilename, pdfFilename) => {
  const response = await api.post("/chat/", {
    question,
    csv_filename: csvFilename,
    pdf_filename: pdfFilename,
    top_k: 3,
  });
  return response.data;
};

export const indexPdf = async (filename) => {
  const response = await api.post("/rag/index", {
    filename,
    collection_name: "documents",
  });
  return response.data;
};

export const getIndexedDocuments = async () => {
  const response = await api.get("/rag/documents");
  return response.data;
};

export const checkHealth = async () => {
  const response = await axios.get(`${API_BASE_URL}/health`, {
    timeout: 10000,
  });
  return response.data;
};
