import { OrganizationApiInstance } from "../API/OrganizationApi";

class OrganizationService {
  async list(params: {
    status?: string;
    ownerUserId?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return OrganizationApiInstance.list(params);
  }

  async listMine(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return OrganizationApiInstance.listMine(params);
  }

  async getById(id: string) {
    return OrganizationApiInstance.getById(id);
  }

  async create(data: { name: string; description: string }) {
    return OrganizationApiInstance.create(data);
  }

  async update(id: string, data: { name?: string; description?: string }) {
    return OrganizationApiInstance.update(id, data);
  }

  async remove(id: string) {
    return OrganizationApiInstance.remove(id);
  }
}

const OrganizationServiceInstance = new OrganizationService();
export { OrganizationService, OrganizationServiceInstance };
