import { authAxiosInstance, normalizeAxiosError } from "@/config/axios-config";
import type { SafeUser } from "@/lib/types";

class AuthApi {
  async login(data: { email: string; password: string }) {
    try {
      const res = await authAxiosInstance.post<{ success: boolean; user: SafeUser }>(
        "/login",
        data,
      );
      return res.data;
    } catch (e) {
      throw normalizeAxiosError(e);
    }
  }

  async register(data: {
    displayName: string;
    email: string;
    password: string;
    role: "VOLUNTEER" | "ORGANIZATION";
  }) {
    try {
      const res = await authAxiosInstance.post<{
        success: boolean;
        message?: string;
        user: SafeUser;
      }>("/register", data);
      return res.data;
    } catch (e) {
      throw normalizeAxiosError(e);
    }
  }

  async logout() {
    try {
      const res = await authAxiosInstance.post<{ success: boolean }>("/logout");
      return res.data;
    } catch (e) {
      throw normalizeAxiosError(e);
    }
  }

  async me() {
    try {
      const res = await authAxiosInstance.get<{ user: SafeUser | null }>("/me");
      return res.data;
    } catch (e) {
      throw normalizeAxiosError(e);
    }
  }
}

const AuthApiInstance = new AuthApi();
export { AuthApi, AuthApiInstance };
