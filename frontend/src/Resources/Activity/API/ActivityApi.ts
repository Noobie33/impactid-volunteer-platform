import { getAxios } from "@/config/axios-config";
import type { Application, PaginatedResponse, Participation } from "@/lib/types";

class ActivityApi {
  async apply(data: { opportunityId?: string; requestId?: string }) {
    return getAxios<Application>({
      url: "/applications",
      method: "POST",
      data,
    });
  }

  async myApplications(params: { status?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Application>>({
      url: "/applications/my",
      params,
      method: "GET",
    });
  }

  async incomingApplications(params: { status?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Application>>({
      url: "/applications/incoming",
      params,
      method: "GET",
    });
  }

  async listApplications(params: {
    opportunityId?: string;
    requestId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return getAxios<PaginatedResponse<Application>>({
      url: "/applications",
      params,
      method: "GET",
    });
  }

  async withdrawApplication(id: string) {
    return getAxios<Application>({
      url: `/applications/${id}/withdraw`,
      method: "PATCH",
    });
  }

  async decideApplication(id: string, status: "ACCEPTED" | "REJECTED") {
    return getAxios<{ application: Application; participation: Participation | null }>({
      url: `/applications/${id}/decision`,
      method: "PATCH",
      data: { status },
    });
  }

  async myParticipations(params: { status?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Participation>>({
      url: "/participations/my",
      params,
      method: "GET",
    });
  }

  async incomingParticipations(params: { status?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Participation>>({
      url: "/participations/incoming",
      params,
      method: "GET",
    });
  }

  async submitCompletion(
    id: string,
    data: { completionNote: string; proposedHours?: number },
  ) {
    return getAxios<Participation>({
      url: `/participations/${id}/complete`,
      method: "PATCH",
      data,
    });
  }
}

const ActivityApiInstance = new ActivityApi();
export { ActivityApi, ActivityApiInstance };
