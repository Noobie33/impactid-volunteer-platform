import { UserApiInstance } from "../API/UserApi";

class UserService {
  async getMe() {
    return UserApiInstance.getMe();
  }

  async updateProfile(data: {
    displayName?: string;
    bio?: string;
    sharingEnabled?: boolean;
  }) {
    return UserApiInstance.updateProfile(data);
  }

  async rotateShareToken() {
    return UserApiInstance.rotateShareToken();
  }

  async getAllUsers(params: { page?: number; limit?: number } = {}) {
    return UserApiInstance.getAllUsers(params);
  }

  async getUserById(id: string) {
    return UserApiInstance.getUserById(id);
  }
}

const UserServiceInstance = new UserService();
export { UserService, UserServiceInstance };
