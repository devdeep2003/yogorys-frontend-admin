import { toast } from "sonner";
import { ApiError } from "../api/client";

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong.";
}

export function notifyError(error: unknown) {
  toast.error(errorMessage(error), { duration: 7000 });
}

export function notifySuccess(message: string) {
  toast.success(message);
}

export async function runAction<T>(work: () => Promise<T>, success: string): Promise<T | null> {
  try {
    const result = await work();
    notifySuccess(success);
    return result;
  } catch (error) {
    notifyError(error);
    return null;
  }
}
