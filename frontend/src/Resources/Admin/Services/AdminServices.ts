import { AdminApiInstance } from "../API/AdminApi";

class AdminService {
  getDashboardSummary() {
    return AdminApiInstance.getDashboardSummary();
  }
  approveOrganization(id: string, reason?: string) {
    return AdminApiInstance.approveOrganization(id, reason);
  }
  rejectOrganization(id: string, reason?: string) {
    return AdminApiInstance.rejectOrganization(id, reason);
  }
  setUserStatus(id: string, status: "ACTIVE" | "SUSPENDED") {
    return AdminApiInstance.setUserStatus(id, status);
  }
  revokeVerification(id: string, reason: string) {
    return AdminApiInstance.revokeVerification(id, reason);
  }
  listFraudFlags(params?: { page?: number; limit?: number }) {
    return AdminApiInstance.listFraudFlags(params);
  }
  reviewFraudFlag(id: string, status: "DISMISSED" | "CONFIRMED") {
    return AdminApiInstance.reviewFraudFlag(id, status);
  }
  listAuditLogs(params?: { page?: number; limit?: number }) {
    return AdminApiInstance.listAuditLogs(params);
  }
  listCauses(params?: { search?: string; page?: number; limit?: number }) {
    return AdminApiInstance.listCauses(params);
  }
  createCause(name: string) {
    return AdminApiInstance.createCause(name);
  }
  updateCause(id: string, data: { name?: string; isActive?: boolean }) {
    return AdminApiInstance.updateCause(id, data);
  }
  deleteCause(id: string) {
    return AdminApiInstance.deleteCause(id);
  }
  listSkills(params?: { search?: string; page?: number; limit?: number }) {
    return AdminApiInstance.listSkills(params);
  }
  createSkill(name: string) {
    return AdminApiInstance.createSkill(name);
  }
  updateSkill(id: string, data: { name?: string; isActive?: boolean }) {
    return AdminApiInstance.updateSkill(id, data);
  }
  deleteSkill(id: string) {
    return AdminApiInstance.deleteSkill(id);
  }
}

const AdminServiceInstance = new AdminService();
export { AdminService, AdminServiceInstance };
