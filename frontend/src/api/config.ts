/**
 * Backend API base URL from environment.
 * Example: http://localhost:5000/api
 *
 * When unset, requests use relative /api/* paths (Vite dev proxy).
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(
  /\/$/,
  "",
);

export function toApiPath(resource: string): string {
  const normalized = resource.replace(/^\//, "");

  if (API_BASE_URL) {
    return `${API_BASE_URL}/${normalized}`;
  }

  return `/api/${normalized}`;
}
