import { TOKEN_EVENT } from "./events";

const TOKEN_STORAGE_KEY = "yogorys_admin_token";

export function getToken(): string | null {
  const value = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function setToken(token: string) {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim());
  window.dispatchEvent(new Event(TOKEN_EVENT));
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  window.dispatchEvent(new Event(TOKEN_EVENT));
}
