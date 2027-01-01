import { CommunityRequestApiInstance } from "../API/CommunityRequestApi";

class CommunityRequestService {
  async list(params: {
    search?: string;
    causeId?: string;
    requesterId?: string;
    date?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return CommunityRequestApiInstance.list(params);
  }

  async listMine(params: {
    search?: string;
    causeId?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    return CommunityRequestApiInstance.listMine(params);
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
    return CommunityRequestApiInstance.create(data);
  }

  async update(id: string, data: Record<string, unknown>) {
    return CommunityRequestApiInstance.update(id, data);
  }

  async remove(id: string) {
    return CommunityRequestApiInstance.remove(id);
  }
}

const CommunityRequestServiceInstance = new CommunityRequestService();
export { CommunityRequestService, CommunityRequestServiceInstance };
