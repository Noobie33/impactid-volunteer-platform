import { ActivityApiInstance } from "../API/ActivityApi";

class ActivityService {
  apply(data: { opportunityId?: string; requestId?: string }) {
    return ActivityApiInstance.apply(data);
  }
  myApplications(params?: { status?: string; page?: number; limit?: number }) {
    return ActivityApiInstance.myApplications(params);
  }
  incomingApplications(params?: { status?: string; page?: number; limit?: number }) {
    return ActivityApiInstance.incomingApplications(params);
  }
  listApplications(params?: {
    opportunityId?: string;
    requestId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    return ActivityApiInstance.listApplications(params);
  }
  withdrawApplication(id: string) {
    return ActivityApiInstance.withdrawApplication(id);
  }
  decideApplication(id: string, status: "ACCEPTED" | "REJECTED") {
    return ActivityApiInstance.decideApplication(id, status);
  }
  myParticipations(params?: { status?: string; page?: number; limit?: number }) {
    return ActivityApiInstance.myParticipations(params);
  }
  incomingParticipations(params?: { status?: string; page?: number; limit?: number }) {
    return ActivityApiInstance.incomingParticipations(params);
  }
  submitCompletion(
    id: string,
    data: { completionNote: string; proposedHours?: number },
  ) {
    return ActivityApiInstance.submitCompletion(id, data);
  }
}

const ActivityServiceInstance = new ActivityService();
export { ActivityService, ActivityServiceInstance };
