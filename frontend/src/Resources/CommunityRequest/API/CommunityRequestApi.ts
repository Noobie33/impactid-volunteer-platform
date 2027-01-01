import { getAxios } from "@/config/axios-config";
import type { CommunityRequest, PaginatedResponse } from "@/lib/types";

class CommunityRequestApi {
  async list(params: {
    search?: string;
    causeId?: string;
    requesterId?: string;
    date?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<CommunityRequest>>({
      url: "/community-requests",
      params,
      method: "GET",
    });
  }

  async listMine(params: {
    search?: string;
    causeId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<CommunityRequest>>({
      url: "/community-requests/my",
      params,
      method: "GET",
    });
  }

  async create(data: {
    causeId: string;
    title: string;
    description: string;
    approximateArea: string;
    startsAt: string;
    endsAt: string;
    isTimeBased?: boolean;
  }) {
    return getAxios<CommunityRequest>({
      url: "/community-requests",
      method: "POST",
      data,
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    return getAxios<CommunityRequest>({
      url: `/community-requests/${id}`,
      method: "PATCH",
      data,
    });
  }

  async remove(id: string) {
    return getAxios<{ message: string }>({
      url: `/community-requests/${id}`,
      method: "DELETE",
    });
  }
}

const CommunityRequestApiInstance = new CommunityRequestApi();
export { CommunityRequestApi, CommunityRequestApiInstance };
