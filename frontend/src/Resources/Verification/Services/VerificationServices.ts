import { VerificationApiInstance } from "../API/VerificationApi";

class VerificationService {
  list(params?: { status?: string; type?: string; page?: number; limit?: number }) {
    return VerificationApiInstance.list(params);
  }
  approve(participationId: string, data?: { confirmedHours?: number }) {
    return VerificationApiInstance.approve(participationId, data);
  }
  reject(participationId: string, data: { reason: string }) {
    return VerificationApiInstance.reject(participationId, data);
  }
}

const VerificationServiceInstance = new VerificationService();
export { VerificationService, VerificationServiceInstance };
