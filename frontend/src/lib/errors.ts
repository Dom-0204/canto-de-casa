import { ApiError } from "./api";

/** Pull a human message out of an ApiError body ({detail: "..." } or 422 {detail: [...]}). */
export function errorDetail(error: unknown, fallback = "Algo deu errado. Tente de novo."): string {
  if (error instanceof ApiError) {
    const detail = (error.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const first = detail[0] as { msg?: string } | undefined;
      if (first?.msg) return first.msg;
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
