import { ApiError } from "./api.gen";
import { BackendUnavailableError, UpdateRequiredError } from "./lovable-api";

export * from "./format";

/** What to tell the person when a request fails. Messages the shop's own rules wrote pass through. */
export function errorText(error: unknown, fallback = "That did not go through. Check your connection and try again."): string {
  if (error instanceof ApiError) {
    const body = error.body as { error?: unknown } | null;
    const said = typeof body?.error === "string" ? body.error : "";
    if (error.status === 400 && said === "Invalid input") return "Some details are missing or not valid. Check the form and try again.";
    if ((error.status === 400 || error.status === 403 || error.status === 404 || error.status === 409) && said && said !== "Not allowed") return said;
    if (error.status === 403) return "You are not allowed to do that.";
    if (error.status === 401) return "Please sign in again.";
    return fallback;
  }
  if (error instanceof BackendUnavailableError) return "The shop's records cannot be reached from this preview.";
  if (error instanceof UpdateRequiredError) return "Update the app to continue.";
  return fallback;
}

export const isAccessError = (error: unknown) => error instanceof ApiError && error.status === 403 && /at the shop/.test(errorText(error));
