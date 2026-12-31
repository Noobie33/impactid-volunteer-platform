import { bearerToken } from "@/helpers/authHelper";
import { iAxios } from "@/interfaces/IAxios";
import axios, { AxiosError } from "axios";
import { z } from "zod";

export const axiosInstance = axios.create({
  baseURL: "/api/proxy",
  withCredentials: true,
});

export const authAxiosInstance = axios.create({
  baseURL: "/api/auth",
  withCredentials: true,
});

export class ApiClientError extends Error {
  status: number;
  messages: string[];

  constructor(message: string, status: number, messages?: string[]) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.messages = messages ?? [message];
  }
}

export function normalizeAxiosError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<{ message?: string | string[]; error?: string }>;
    const status = err.response?.status ?? 500;
    const raw = err.response?.data?.message;
    if (Array.isArray(raw) && raw.length > 0) {
      return new ApiClientError(raw.join(" • "), status, raw);
    }
    if (typeof raw === "string" && raw.trim()) {
      return new ApiClientError(raw, status, [raw]);
    }
    return new ApiClientError(
      err.message || "Request failed. Please try again.",
      status,
    );
  }
  if (error instanceof Error) {
    return new ApiClientError(error.message, 500);
  }
  return new ApiClientError("Unexpected error occurred", 500);
}

export const getAxios = async <T = unknown, S extends z.ZodTypeAny = z.ZodTypeAny>(
  info: iAxios<Record<string, unknown>, unknown>,
  responseSchema: S | null = null,
): Promise<T> => {
  const { url, params, data, method = "GET" } = info;
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
  const token = bearerToken();

  const headers: Record<string, string> = {
    "Content-Type": isFormData
      ? "multipart/form-data"
      : "application/json;charset=UTF-8",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await axiosInstance.request({
      method,
      url,
      params,
      ...(method.toUpperCase() === "GET" ? {} : { data }),
      headers,
    });
    return (
      responseSchema ? responseSchema.parse(response.data) : response.data
    ) as T;
  } catch (error) {
    throw normalizeAxiosError(error);
  }
};
