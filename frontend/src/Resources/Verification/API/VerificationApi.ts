import { getAxios } from "@/config/axios-config";
import type { PaginatedResponse, VerificationItem } from "@/lib/types";

class VerificationApi {
  async list(params: {
    status?: string;
    type?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<VerificationItem>>({
      url: "/verifications",
      params,
      method: "GET",
    });
  }

  async approve(participationId: string, data: { confirmedHours?: number } = {}) {
    return getAxios<{ success: boolean; data: unknown }>({
      url: `/verifications/${participationId}/approve`,
      method: "POST",
      data,
    });
  }

  async reject(participationId: string, data: { reason: string }) {
    return getAxios<{ success: boolean; data: unknown }>({
      url: `/verifications/${participationId}/reject`,
      method: "POST",
      data,
    });
  }
}

const VerificationApiInstance = new VerificationApi();
export { VerificationApi, VerificationApiInstance };
