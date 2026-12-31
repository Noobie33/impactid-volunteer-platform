import { getAxios } from "@/config/axios-config";
import type {
  AuditLog,
  Cause,
  DashboardSummary,
  FraudFlag,
  PaginatedResponse,
  Skill,
} from "@/lib/types";

class AdminApi {
  async getDashboardSummary() {
    return getAxios<DashboardSummary>({
      url: "/dashboard/summary",
      method: "GET",
    });
  }

  async approveOrganization(id: string, reason?: string) {
    return getAxios({
      url: `/admin/organizations/${id}/approve`,
      method: "PATCH",
      data: reason ? { reason } : {},
    });
  }

  async rejectOrganization(id: string, reason?: string) {
    return getAxios({
      url: `/admin/organizations/${id}/reject`,
      method: "PATCH",
      data: reason ? { reason } : {},
    });
  }

  async setUserStatus(id: string, status: "ACTIVE" | "SUSPENDED") {
    return getAxios({
      url: `/admin/users/${id}/status`,
      method: "PATCH",
      data: { status },
    });
  }

  async revokeVerification(id: string, reason: string) {
    return getAxios({
      url: `/admin/verifications/${id}/revoke`,
      method: "POST",
      data: { reason },
    });
  }

  async listFraudFlags(params: { page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<FraudFlag>>({
      url: "/admin/fraud-flags",
      params,
      method: "GET",
    });
  }

  async reviewFraudFlag(id: string, status: "DISMISSED" | "CONFIRMED") {
    return getAxios({
      url: `/admin/fraud-flags/${id}`,
      method: "PATCH",
      data: { status },
    });
  }

  async listAuditLogs(params: { page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<AuditLog>>({
      url: "/admin/audit-logs",
      params,
      method: "GET",
    });
  }

  // Catalogs (Causes & Skills)
  async listCauses(params: { search?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Cause>>({
      url: "/causes",
      params,
      method: "GET",
    });
  }

  async createCause(name: string) {
    return getAxios<Cause>({ url: "/causes", method: "POST", data: { name } });
  }

  async updateCause(id: string, data: { name?: string; isActive?: boolean }) {
    return getAxios<Cause>({ url: `/causes/${id}`, method: "PATCH", data });
  }

  async deleteCause(id: string) {
    return getAxios({ url: `/causes/${id}`, method: "DELETE" });
  }

  async listSkills(params: { search?: string; page?: number; limit?: number } = {}) {
    return getAxios<PaginatedResponse<Skill>>({
      url: "/skills",
      params,
      method: "GET",
    });
  }

  async createSkill(name: string) {
    return getAxios<Skill>({ url: "/skills", method: "POST", data: { name } });
  }

  async updateSkill(id: string, data: { name?: string; isActive?: boolean }) {
    return getAxios<Skill>({ url: `/skills/${id}`, method: "PATCH", data });
  }

  async deleteSkill(id: string) {
    return getAxios({ url: `/skills/${id}`, method: "DELETE" });
  }
}

const AdminApiInstance = new AdminApi();
export { AdminApi, AdminApiInstance };
