import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:5000",
});

export const encryptImage = (formData) =>
  API.post("/encrypt", formData);

export const decryptImage = (formData) =>
  API.post("/decrypt", formData);