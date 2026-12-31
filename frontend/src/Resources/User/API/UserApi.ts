import { getAxios } from "@/config/axios-config";
import type { PaginatedResponse, SafeUser } from "@/lib/types";

class UserApi {
  async getMe() {
    return getAxios<Record<string, unknown>>({ url: "/users/me", method: "GET" });
  }

  async updateProfile(data: {
    displayName?: string;
    bio?: string;
    sharingEnabled?: boolean;
  }) {
    return getAxios({ url: "/users/me/profile", method: "PATCH", data });
  }

  async rotateShareToken() {
    return getAxios<{ shareToken: string; sharingEnabled: boolean }>({
      url: "/users/me/profile/rotate-token",
      method: "POST",
    });
  }

  async getAllUsers(params: { page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<SafeUser & { profile?: { displayName: string; bio: string | null } }>>({
      url: "/users",
      params,
      method: "GET",
    });
  }

  async getUserById(id: string) {
    return getAxios<SafeUser>({ url: `/users/${id}`, method: "GET" });
  }
}

const UserApiInstance = new UserApi();
export { UserApi, UserApiInstance };
