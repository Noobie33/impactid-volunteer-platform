import { AuthApiInstance } from "../API/AuthApi";
import { login as cacheUser, logout as clearUser } from "@/helpers/authHelper";

class AuthService {
  async login(credentials: { email: string; password: string }) {
    const result = await AuthApiInstance.login(credentials);
    if (result.user) cacheUser(result.user);
    return result;
  }

  async register(payload: {
    displayName: string;
    email: string;
    password: string;
    role: "VOLUNTEER" | "ORGANIZATION";
  }) {
    const result = await AuthApiInstance.register(payload);
    if (result.user) cacheUser(result.user);
    return result;
  }

  async logout() {
    try {
      await AuthApiInstance.logout();
    } finally {
      clearUser();
    }
  }

  async me() {
    const result = await AuthApiInstance.me();
    if (result.user) cacheUser(result.user);
    return result.user;
  }
}

const AuthServiceInstance = new AuthService();
export { AuthService, AuthServiceInstance };
