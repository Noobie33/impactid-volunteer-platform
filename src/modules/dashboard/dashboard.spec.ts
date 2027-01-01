import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { DataSource } from "typeorm";
import { Role } from "@/common/enums/role.enum";
import { DashboardService } from "@/modules/dashboard/dashboard.service";
import { UserEntity } from "@/modules/user/entities/user.entity";
import { ProfileEntity } from "@/modules/user/entities/profile.entity";
import { ImpactRecordEntity } from "@/modules/impact-passport/entities/impact-record.entity";
import { ParticipationEntity } from "@/modules/participation/entities/participation.entity";
import { OrganizationEntity } from "@/modules/organization/entities/organization.entity";
import { FraudFlagEntity } from "@/modules/fraud-flag/entities/fraud-flag.entity";
import { AuditLogEntity } from "@/modules/audit-log/entities/audit-log.entity";
import { VerificationEntity } from "@/modules/verification/entities/verification.entity";

const VOLUNTEER_ID = "11111111-1111-4111-8111-111111111111";
const ADMIN_ID = "22222222-2222-4222-8222-222222222222";
const ORG_ID = "33333333-3333-4333-8333-333333333333";

function currentMonthDate(day = "10") {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${day}`;
}

describe("DashboardService", () => {
  it("rejects invalid non-UUID actor IDs with UnauthorizedException", async () => {
    const db = { manager: {} } as unknown as DataSource;
    const service = new DashboardService(db);

    await expect(service.getSummary("not-a-uuid")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("rejects suspended accounts with ForbiddenException", async () => {
    const manager = {
      findOneBy: jest.fn().mockResolvedValue({
        id: VOLUNTEER_ID,
        role: Role.VOLUNTEER,
        status: "SUSPENDED",
      }),
    };
    const service = new DashboardService({ manager } as unknown as DataSource);

    await expect(service.getSummary(VOLUNTEER_ID)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("computes source-separated hours, 6-month chart buckets, and cause breakdown for Volunteers", async () => {
    const thisMonth = currentMonthDate("12");
    const manager = {
      findOneBy: jest.fn().mockResolvedValue({
        id: VOLUNTEER_ID,
        email: "intisar@impactid.org",
        role: Role.VOLUNTEER,
        status: "ACTIVE",
      }),
      findOne: jest.fn().mockImplementation((entity) => {
        if (entity === ProfileEntity) {
          return Promise.resolve({
            userId: VOLUNTEER_ID,
            displayName: "Intisar Jaman Chowdhoury",
            sharingEnabled: true,
            shareToken: "cb5a43c5-5ed4-4888-b185-8957ebe7467d",
          });
        }
        return Promise.resolve(null);
      }),
      find: jest.fn().mockImplementation((entity) => {
        if (entity === ImpactRecordEntity) {
          return Promise.resolve([
            {
              id: "rec-1",
              sourceType: "ORGANIZATION_VERIFIED",
              status: "ACTIVE",
              visibility: "PUBLIC",
              activityDate: thisMonth,
              verification: { confirmedHours: "6.00" },
              cause: { id: "cause-env", name: "Environment & Climate" },
            },
            {
              id: "rec-2",
              sourceType: "COMMUNITY_VERIFIED",
              status: "ACTIVE",
              visibility: "PUBLIC",
              activityDate: thisMonth,
              verification: { confirmedHours: "2.00" },
              cause: { id: "cause-edu", name: "Education & Tutoring" },
            },
            {
              id: "rec-3",
              sourceType: "SELF_REPORTED",
              status: "ACTIVE",
              visibility: "PRIVATE",
              activityDate: thisMonth,
              selfReportedHours: "5.00",
              verification: null,
              cause: { id: "cause-edu", name: "Education & Tutoring" },
            },
          ]);
        }
        if (entity === ParticipationEntity) {
          return Promise.resolve([]);
        }
        return Promise.resolve([]);
      }),
      count: jest
        .fn()
        .mockResolvedValueOnce(1) // activeParticipations
        .mockResolvedValueOnce(2), // pendingVerifications
    };

    const service = new DashboardService({ manager } as unknown as DataSource);
    const result = await service.getSummary(VOLUNTEER_ID);

    expect(result.role).toBe(Role.VOLUNTEER);
    expect(result.displayName).toBe("Intisar Jaman Chowdhoury");
    expect(result.kpis).toMatchObject({
      totalVerifiedHours: 8,
      organizationVerifiedHours: 6,
      communityVerifiedHours: 2,
      selfReportedHours: 5,
      activeParticipations: 1,
      pendingVerifications: 2,
      sharingEnabled: true,
      publicRecordsCount: 2,
    });
    expect(result.monthlyHours).toHaveLength(6);
    const latestBucket = result.monthlyHours[result.monthlyHours.length - 1];
    expect(latestBucket.orgHours).toBe(6);
    expect(latestBucket.communityHours).toBe(2);
    expect(result.causeBreakdown).toEqual([
      {
        id: "cause-env",
        name: "Environment & Climate",
        hours: 6,
        count: 1,
        percentage: 75,
      },
      {
        id: "cause-edu",
        name: "Education & Tutoring",
        hours: 2,
        count: 1,
        percentage: 25,
      },
    ]);
  });

  it("returns zeroed metrics cleanly for an Organization owner with no organizations yet", async () => {
    const manager = {
      findOneBy: jest.fn().mockResolvedValue({
        id: ORG_ID,
        email: "org@greenearth.org",
        role: Role.ORGANIZATION,
        status: "ACTIVE",
      }),
      findOne: jest.fn().mockResolvedValue({
        userId: ORG_ID,
        displayName: "Umme Fahmida Sultana",
      }),
      find: jest.fn().mockImplementation((entity) => {
        if (entity === OrganizationEntity) return Promise.resolve([]);
        return Promise.resolve([]);
      }),
    };

    const service = new DashboardService({ manager } as unknown as DataSource);
    const result = await service.getSummary(ORG_ID);

    expect(result.role).toBe(Role.ORGANIZATION);
    expect(result.kpis).toMatchObject({
      totalOrganizations: 0,
      approvedOrganizations: 0,
      pendingOrganizations: 0,
      openOpportunities: 0,
      pendingApplications: 0,
      pendingVerifications: 0,
      totalApprovedHours: 0,
    });
    expect(result.monthlyHours).toHaveLength(6);
    expect(result.recentFeed).toEqual([]);
  });

  it("aggregates governance KPIs and audit feed for Administrators", async () => {
    const createdAt = new Date("2027-01-01T12:00:00Z");
    const manager = {
      findOneBy: jest.fn().mockResolvedValue({
        id: ADMIN_ID,
        email: "admin@impactid.org",
        role: Role.ADMINISTRATOR,
        status: "ACTIVE",
      }),
      findOne: jest.fn().mockResolvedValue({
        userId: ADMIN_ID,
        displayName: "Shazzad Hossain Setu",
      }),
      find: jest.fn().mockImplementation((entity) => {
        if (entity === ImpactRecordEntity) return Promise.resolve([]);
        if (entity === AuditLogEntity) {
          return Promise.resolve([
            {
              id: "audit-1",
              actorId: ADMIN_ID,
              action: "ORGANIZATION_APPROVED",
              targetType: "organization",
              targetId: "org-1",
              reason: "Verified documents",
              createdAt,
            },
          ]);
        }
        return Promise.resolve([]);
      }),
      findBy: jest.fn().mockResolvedValue([
        { userId: ADMIN_ID, displayName: "Shazzad Hossain Setu" },
      ]),
      count: jest.fn().mockImplementation((entity, opts) => {
        if (entity === OrganizationEntity) return Promise.resolve(2);
        if (entity === FraudFlagEntity) return Promise.resolve(3);
        if (entity === UserEntity && opts?.where?.status === "SUSPENDED")
          return Promise.resolve(1);
        if (entity === UserEntity) return Promise.resolve(6);
        if (entity === AuditLogEntity) return Promise.resolve(12);
        if (entity === VerificationEntity) return Promise.resolve(5);
        return Promise.resolve(0);
      }),
    };

    const service = new DashboardService({ manager } as unknown as DataSource);
    const result = await service.getSummary(ADMIN_ID);

    expect(result.role).toBe(Role.ADMINISTRATOR);
    expect(result.kpis).toMatchObject({
      pendingOrganizations: 2,
      openFraudFlags: 3,
      totalUsers: 6,
      activeUsers: 5,
      suspendedUsers: 1,
      totalAuditLogs: 12,
      approvedVerifications: 5,
    });
    expect(result.recentFeed).toHaveLength(1);
    expect(result.recentFeed[0].title).toBe("ORGANIZATION APPROVED");
    expect(result.recentFeed[0].subtitle).toContain("Shazzad Hossain Setu");
  });
});
