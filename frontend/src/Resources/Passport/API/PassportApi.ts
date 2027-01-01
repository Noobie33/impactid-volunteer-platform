import { getAxios } from "@/config/axios-config";
import type { ImpactPassportResponse, PublicPassportResponse } from "@/lib/types";

class PassportApi {
  async getMyPassport() {
    return getAxios<ImpactPassportResponse>({
      url: "/impact-passport/me",
      method: "GET",
    });
  }

  async createSelfReported(data: {
    title: string;
    activityDate: string;
    causeId?: string;
    selfReportedHours?: number;
    visibility?: "PUBLIC" | "PRIVATE";
  }) {
    return getAxios({
      url: "/impact-passport/self-reported",
      method: "POST",
      data,
    });
  }

  async updateRecord(id: string, data: Record<string, unknown>) {
    return getAxios({
      url: `/impact-passport/records/${id}`,
      method: "PATCH",
      data,
    });
  }

  async deleteSelfReported(id: string) {
    return getAxios<{ message: string }>({
      url: `/impact-passport/records/${id}`,
      method: "DELETE",
    });
  }

  async getSharingSettings() {
    return getAxios<{
      userId: string;
      displayName: string;
      sharingEnabled: boolean;
      shareToken: string;
      publicPassportPath: string;
    }>({
      url: "/public-sharing/settings",
      method: "GET",
    });
  }

  async updateSharingSettings(sharingEnabled: boolean) {
    return getAxios<{
      userId: string;
      displayName: string;
      sharingEnabled: boolean;
      shareToken: string;
      publicPassportPath: string;
    }>({
      url: "/public-sharing/settings",
      method: "PATCH",
      data: { sharingEnabled },
    });
  }

  async rotateShareToken() {
    return getAxios<{
      userId: string;
      sharingEnabled: boolean;
      shareToken: string;
      publicPassportPath: string;
    }>({
      url: "/public-sharing/rotate-token",
      method: "POST",
    });
  }

  async updateRecordVisibility(id: string, visibility: "PUBLIC" | "PRIVATE") {
    return getAxios({
      url: `/public-sharing/records/${id}/visibility`,
      method: "PATCH",
      data: { visibility },
    });
  }

  async getPublicPassport(shareToken: string) {
    return getAxios<PublicPassportResponse>({
      url: `/public-sharing/passport/${shareToken}`,
      method: "GET",
    });
  }
}

const PassportApiInstance = new PassportApi();
export { PassportApi, PassportApiInstance };
