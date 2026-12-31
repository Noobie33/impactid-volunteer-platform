import { PassportApiInstance } from "../API/PassportApi";

class PassportService {
  getMyPassport() {
    return PassportApiInstance.getMyPassport();
  }
  createSelfReported(data: {
    title: string;
    activityDate: string;
    causeId?: string;
    selfReportedHours?: number;
    visibility?: "PUBLIC" | "PRIVATE";
  }) {
    return PassportApiInstance.createSelfReported(data);
  }
  updateRecord(id: string, data: Record<string, unknown>) {
    return PassportApiInstance.updateRecord(id, data);
  }
  deleteSelfReported(id: string) {
    return PassportApiInstance.deleteSelfReported(id);
  }
  getSharingSettings() {
    return PassportApiInstance.getSharingSettings();
  }
  updateSharingSettings(sharingEnabled: boolean) {
    return PassportApiInstance.updateSharingSettings(sharingEnabled);
  }
  rotateShareToken() {
    return PassportApiInstance.rotateShareToken();
  }
  updateRecordVisibility(id: string, visibility: "PUBLIC" | "PRIVATE") {
    return PassportApiInstance.updateRecordVisibility(id, visibility);
  }
  getPublicPassport(shareToken: string) {
    return PassportApiInstance.getPublicPassport(shareToken);
  }
}

const PassportServiceInstance = new PassportService();
export { PassportService, PassportServiceInstance };
