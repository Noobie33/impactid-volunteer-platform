import { getAxios } from "@/config/axios-config";
import type { Opportunity, PaginatedResponse } from "@/lib/types";

class OpportunityApi {
  async list(params: {
    search?: string;
    causeId?: string;
    skillId?: string;
    organizationId?: string;
    date?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<Opportunity>>({
      url: "/opportunities",
      params,
      method: "GET",
    });
  }

  async getById(id: string) {
    return getAxios<Opportunity>({
      url: `/opportunities/${id}`,
      method: "GET",
    });
  }

  async create(data: {
    organizationId: string;
    causeId: string;
    title: string;
    description: string;
    location?: string;
    startsAt: string;
    endsAt: string;
    capacity: number;
    isTimeBased?: boolean;
    skillIds?: string[];
  }) {
    return getAxios<Opportunity>({
      url: "/opportunities",
      method: "POST",
      data,
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    return getAxios<Opportunity>({
      url: `/opportunities/${id}`,
      method: "PATCH",
      data,
    });
  }

  async remove(id: string) {
    return getAxios<{ message: string }>({
      url: `/opportunities/${id}`,
      method: "DELETE",
    });
  }
}

const OpportunityApiInstance = new OpportunityApi();
export { OpportunityApi, OpportunityApiInstance };
