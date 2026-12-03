import { getToken } from "../utils/token";
import { SLOW_EVENT, UNAUTHORISED_EVENT } from "../utils/events";

const rawBase = import.meta.env.VITE_API_BASE_URL?.trim();
export const API_BASE_URL = (rawBase && rawBase.length > 0 ? rawBase : "https://yogorys.onrender.com").replace(
  /\/+$/,
  "",
);

const REQUEST_TIMEOUT_MS = 90_000;
const SLOW_NOTICE_MS = 8_000;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function apiHostLabel(): string {
  try {
    return new URL(API_BASE_URL).host;
  } catch {
    return API_BASE_URL;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

export async function authorizedFetch(path: string, options: RequestOptions = {}): Promise<Response> {
  const { body, auth, headers: initHeaders, ...rest } = options;
  const headers = new Headers(initHeaders);
  const needsAuth = auth ?? path.startsWith("/admin");

  if (needsAuth) {
    const token = getToken();
    if (!token) throw new ApiError(401, "Enter the admin token to continue.");
    headers.set("Authorization", `Bearer ${token}`);
  }

  let payload: BodyInit | undefined;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  const suffix = path.startsWith("/") ? path : `/${path}`;
  const slowTimer = window.setTimeout(() => {
    window.dispatchEvent(new Event(SLOW_EVENT));
  }, SLOW_NOTICE_MS);

  try {
    return await fetch(`${API_BASE_URL}${suffix}`, {
      ...rest,
      headers,
      body: payload,
      cache: "no-store",
      signal: rest.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(
        0,
        "The server took too long to respond. It may still be waking up — press Check API Health and try again.",
      );
    }
    throw new ApiError(
      0,
      "Could not reach the server. It may be waking up — press Check API Health and try again.",
    );
  } finally {
    window.clearTimeout(slowTimer);
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await authorizedFetch(path, options);
  await assertOk(response);
  return parseSuccess<T>(response);
}

export async function assertOk(response: Response): Promise<void> {
  if (response.ok) return;
  throw await errorFromResponse(response);
}

export function expectArray<T>(data: unknown, label: string): T[] {
  if (!Array.isArray(data)) {
    throw new ApiError(500, `Unexpected ${label} response from the server.`);
  }
  return data as T[];
}

async function parseSuccess<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text.trim()) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}

async function errorFromResponse(response: Response): Promise<ApiError> {
  if (response.status === 403) {
    window.dispatchEvent(new Event(UNAUTHORISED_EVENT));
    await response.text().catch(() => "");
    return new ApiError(403, "Admin not authorised");
  }

  const text = await response.text().catch(() => "");
  return new ApiError(response.status, messageFromBody(text, response.status));
}

function messageFromBody(text: string, status: number): string {
  if (!text.trim()) return `Request failed (${status}).`;
  try {
    const body = JSON.parse(text) as unknown;
    if (typeof body === "string" && body.trim()) return body;
    if (body && typeof body === "object") {
      const detail = (body as { detail?: unknown }).detail;
      if (typeof detail === "string" && detail.trim()) return detail;
      if (Array.isArray(detail)) return validationMessage(detail);
      const message = (body as { message?: unknown }).message;
      if (typeof message === "string" && message.trim()) return message;
    }
  } catch {
    return text.trim();
  }
  return `Request failed (${status}).`;
}

function validationMessage(detail: unknown[]): string {
  const parts = detail.map((item) => {
    if (!item || typeof item !== "object") return "Invalid value";
    const record = item as { loc?: unknown; msg?: unknown };
    const msg = typeof record.msg === "string" ? record.msg : "Invalid value";
    const loc = Array.isArray(record.loc)
      ? record.loc
          .filter((part) => part !== "body" && part !== "query" && part !== "path")
          .join(".")
      : "";
    return loc ? `${loc}: ${msg}` : msg;
  });
  return parts.join(" ") || "Some fields are invalid.";
}
