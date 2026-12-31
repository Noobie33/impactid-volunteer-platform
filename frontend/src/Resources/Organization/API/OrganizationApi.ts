import { getAxios } from "@/config/axios-config";
import type { Organization, PaginatedResponse } from "@/lib/types";

class OrganizationApi {
  async list(params: {
    status?: string;
    ownerUserId?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<Organization>>({
      url: "/organizations",
      params,
      method: "GET",
    });
  }

  async listMine(params: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<Organization>>({
      url: "/organizations/my",
      params,
      method: "GET",
    });
  }

  async getById(id: string) {
    return getAxios<Organization>({
      url: `/organizations/${id}`,
      method: "GET",
    });
  }

  async create(data: { name: string; description: string }) {
    return getAxios<Organization>({
      url: "/organizations",
      method: "POST",
      data,
    });
  }

  async update(id: string, data: { name?: string; description?: string }) {
    return getAxios<Organization>({
      url: `/organizations/${id}`,
      method: "PATCH",
      data,
    });
  }

  async remove(id: string) {
    return getAxios<{ message: string }>({
      url: `/organizations/${id}`,
      method: "DELETE",
    });
  }
}

const OrganizationApiInstance = new OrganizationApi();
export { OrganizationApi, OrganizationApiInstance };
