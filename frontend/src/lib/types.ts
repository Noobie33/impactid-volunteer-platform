export type Role = "VOLUNTEER" | "ORGANIZATION" | "ADMINISTRATOR";
export type UserStatus = "ACTIVE" | "SUSPENDED";
export type OrgApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ActivityStatus = "OPEN" | "CLOSED" | "CANCELLED";
export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
export type ParticipationStatus =
  | "ACCEPTED"
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "REVOKED";
export type VerificationType = "ORGANIZATION" | "COMMUNITY";
export type VerificationStatus = "APPROVED" | "REJECTED" | "REVOKED";
export type ImpactSourceType =
  | "ORGANIZATION_VERIFIED"
  | "COMMUNITY_VERIFIED"
  | "SELF_REPORTED";
export type ImpactRecordStatus = "ACTIVE" | "REVOKED";
export type RecordVisibility = "PUBLIC" | "PRIVATE";
export type FraudFlagStatus = "OPEN" | "DISMISSED" | "CONFIRMED";

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success?: boolean;
  data: T[];
  meta: PaginationMeta;
}

export interface SafeUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  displayName: string;
  bio: string | null;
  sharingEnabled: boolean;
  shareToken: string | null;
  createdAt?: string;
}

export interface Cause {
  id: string;
  name: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Skill {
  id: string;
  name: string;
  isActive: boolean;
  createdAt?: string;
}

export interface Organization {
  id: string;
  ownerUserId: string;
  ownerDisplayName?: string | null;
  name: string;
  description: string | null;
  approvalStatus: OrgApprovalStatus;
  approvedById?: string | null;
  approvedAt?: string | null;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  organizationId: string;
  causeId: string;
  title: string;
  description: string;
  location: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number;
  acceptedCount?: number;
  isTimeBased: boolean;
  status: ActivityStatus;
  organization?: Organization;
  cause?: Cause;
  skills?: Skill[];
  createdAt?: string;
}

export interface CommunityRequest {
  id: string;
  requesterId: string;
  requesterDisplayName?: string;
  causeId: string;
  title: string;
  description: string;
  approximateArea: string;
  startsAt: string;
  endsAt: string;
  isTimeBased: boolean;
  status: ActivityStatus;
  cause?: Cause;
  createdAt: string;
}

export interface Application {
  id: string;
  volunteerId: string;
  volunteerDisplayName?: string;
  opportunityId: string | null;
  requestId: string | null;
  status: ApplicationStatus;
  appliedAt: string;
  opportunity?: Opportunity | null;
  request?: CommunityRequest | null;
}

export interface Participation {
  id: string;
  applicationId: string;
  volunteerId: string;
  volunteerDisplayName?: string;
  status: ParticipationStatus;
  acceptedAt: string;
  completionNote: string | null;
  proposedHours: string | null;
  completedAt: string | null;
  application?: Application;
}

export interface VerificationItem {
  id: string;
  participationId: string;
  verifierId: string;
  verifierName: string;
  volunteerId: string;
  volunteerName: string;
  type: VerificationType;
  status: VerificationStatus;
  confirmedHours: string | null;
  reason: string | null;
  decidedAt: string;
  participationStatus: ParticipationStatus;
  activityTitle: string;
  organizationName: string | null;
}

export interface PassportTimelineItem {
  id: string;
  title: string;
  activityDate: string;
  sourceType: ImpactSourceType;
  status: ImpactRecordStatus;
  visibility: RecordVisibility;
  confirmedHours: number | null;
  selfReportedHours: number | null;
  confirmingSource: string;
  cause: { id: string; name: string } | null;
  skills: { id: string; name: string }[];
  createdAt: string;
}

export interface ImpactPassportResponse {
  profile: {
    userId: string;
    displayName: string;
    bio: string | null;
    sharingEnabled: boolean;
    shareToken: string;
  } | null;
  summary: {
    verifiedActivityCount: number;
    organizationVerifiedCount: number;
    communityVerifiedCount: number;
    selfReportedCount: number;
    revokedCount: number;
    hoursBySource: {
      organizationVerifiedHours: number;
      communityVerifiedHours: number;
      totalVerifiedHours: number;
      selfReportedHoursUnverified: number;
    };
  };
  causes: { id: string; name: string; count: number }[];
  organizations: { id: string; name: string; verifiedCount: number }[];
  skills: { id: string; name: string }[];
  timeline: PassportTimelineItem[];
}

export interface PublicPassportResponse {
  volunteer: {
    displayName: string;
    bio: string | null;
  };
  verifiedSummary: {
    visibleVerifiedActivityCount: number;
    organizationVerifiedHours: number;
    communityVerifiedHours: number;
    totalVisibleVerifiedHours: number;
  };
  causes: { id: string; name: string; count: number }[];
  skills: { id: string; name: string }[];
  records: {
    id: string;
    title: string;
    activityDate: string;
    verificationSource: ImpactSourceType;
    currentStatus: ImpactRecordStatus;
    confirmingSource: string;
    confirmedHours: number | null;
    selfReportedHours: number | null;
    revocationOrDecisionNote: string | null;
    cause: { id: string; name: string } | null;
    skills: { id: string; name: string }[];
  }[];
}

export interface FraudFlag {
  id: string;
  participationId: string;
  ruleCode: string;
  details: Record<string, unknown>;
  status: FraudFlagStatus;
  reviewedById: string | null;
  createdAt: string;
  reviewedAt: string | null;
  volunteerName?: string | null;
  activityTitle?: string;
  participationStatus?: ParticipationStatus | null;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorName?: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface DashboardSummary {
  role: Role;
  displayName: string;
  kpis: Record<string, number | boolean | string | null>;
  monthlyHours: {
    key: string;
    month: string;
    orgHours: number;
    communityHours: number;
  }[];
  causeBreakdown: {
    id: string;
    name: string;
    hours: number;
    count: number;
    percentage: number;
  }[];
  recentFeed: {
    id: string;
    status: string;
    sourceType: string;
    title: string;
    subtitle: string;
    timestamp: string;
  }[];
}
