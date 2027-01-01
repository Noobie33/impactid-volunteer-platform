import { OpportunityApiInstance } from "../API/OpportunityApi";

class OpportunityService {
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
    return OpportunityApiInstance.list(params);
  }

  async getById(id: string) {
    return OpportunityApiInstance.getById(id);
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
    return OpportunityApiInstance.create(data);
  }

  async update(id: string, data: Record<string, unknown>) {
    return OpportunityApiInstance.update(id, data);
  }

  async remove(id: string) {
    return OpportunityApiInstance.remove(id);
  }
}

const OpportunityServiceInstance = new OpportunityService();
export { OpportunityService, OpportunityServiceInstance };
