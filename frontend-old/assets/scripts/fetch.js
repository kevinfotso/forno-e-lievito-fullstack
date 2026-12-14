const configuredApiBase = document.querySelector('meta[name="api-base-url"]').content.trim();
const liveServerApiBase = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  && window.location.port === "5500"
  ? "http://localhost:8081"
  : "";
const API_BASE_URL = (configuredApiBase || liveServerApiBase).replace(/\/$/, "");
let adminAuthorization = "";

function setAdminAuthorization(value) {
  adminAuthorization = value;
}

async function apiRequest(path, options = {}, admin = false) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (admin && adminAuthorization) {
    headers.set("Authorization", adminAuthorization);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    const validationMessage = body?.errors
      ? Object.values(body.errors).join(" ")
      : "";
    throw new Error(validationMessage || body?.message || `Richiesta non riuscita (${response.status}).`);
  }
  return body;
}

function pageContent(response) {
  return Array.isArray(response) ? response : response?.content || [];
}
