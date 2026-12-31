import { Injectable } from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { Role } from "@/common/enums/role.enum";
import { activeActor } from "@/modules/admin/access";
import { UserEntity } from "@/modules/user/entities/user.entity";
import { ProfileEntity } from "@/modules/user/entities/profile.entity";
import { OrganizationEntity } from "@/modules/organization/entities/organization.entity";
import { OpportunityEntity } from "@/modules/opportunity/entities/opportunity.entity";
import { ApplicationEntity } from "@/modules/application/entities/application.entity";
import { ParticipationEntity } from "@/modules/participation/entities/participation.entity";
import { VerificationEntity } from "@/modules/verification/entities/verification.entity";
import { ImpactRecordEntity } from "@/modules/impact-passport/entities/impact-record.entity";
import { FraudFlagEntity } from "@/modules/fraud-flag/entities/fraud-flag.entity";
import { AuditLogEntity } from "@/modules/audit-log/entities/audit-log.entity";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function buildLastSixMonthsBuckets() {
  const now = new Date();
  const buckets: {
    key: string;
    month: string;
    orgHours: number;
    communityHours: number;
  }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      month: MONTH_LABELS[d.getMonth()],
      orgHours: 0,
      communityHours: 0,
    });
  }
  return buckets;
}

@Injectable()
export class DashboardService {
  constructor(private readonly db: DataSource) {}

  async getSummary(actorId: string) {
    const manager = this.db.manager;
    const actor = await activeActor(manager, actorId);
    const profile = await manager.findOne(ProfileEntity, {
      where: { userId: actor.id },
    });

    const monthlyBuckets = buildLastSixMonthsBuckets();
    const bucketMap = new Map(monthlyBuckets.map((b) => [b.key, b]));

    const causeHoursMap = new Map<
      string,
      { id: string; name: string; hours: number; count: number }
    >();

    // Helper to compute monthly & cause breakdowns from active verified impact records
    const accumulateImpactRecords = async (
      where: Record<string, unknown> = {},
    ) => {
      const records = await manager.find(ImpactRecordEntity, {
        where: { status: "ACTIVE", ...where },
        relations: ["cause", "verification"],
        order: { activityDate: "DESC" },
      });

      let orgHours = 0;
      let communityHours = 0;
      let selfReportedHours = 0;

      for (const rec of records) {
        const hrs = rec.verification?.confirmedHours
          ? Number(rec.verification.confirmedHours) || 0
          : 0;

        if (rec.sourceType === "ORGANIZATION_VERIFIED") {
          orgHours += hrs;
        } else if (rec.sourceType === "COMMUNITY_VERIFIED") {
          communityHours += hrs;
        } else {
          selfReportedHours += Number(rec.selfReportedHours) || 0;
          continue;
        }

        const dateStr = String(rec.activityDate ?? "").slice(0, 7);
        const bucket = bucketMap.get(dateStr);
        if (bucket) {
          if (rec.sourceType === "ORGANIZATION_VERIFIED") {
            bucket.orgHours = Number((bucket.orgHours + hrs).toFixed(2));
          } else {
            bucket.communityHours = Number(
              (bucket.communityHours + hrs).toFixed(2),
            );
          }
        }

        if (rec.cause) {
          const prev = causeHoursMap.get(rec.cause.id) ?? {
            id: rec.cause.id,
            name: rec.cause.name,
            hours: 0,
            count: 0,
          };
          prev.hours = Number((prev.hours + hrs).toFixed(2));
          prev.count += 1;
          causeHoursMap.set(rec.cause.id, prev);
        }
      }

      return {
        orgHours: Number(orgHours.toFixed(2)),
        communityHours: Number(communityHours.toFixed(2)),
        totalVerifiedHours: Number((orgHours + communityHours).toFixed(2)),
        selfReportedHours: Number(selfReportedHours.toFixed(2)),
        publicRecordsCount: records.filter((r) => r.visibility === "PUBLIC")
          .length,
        records,
      };
    };

    const formatCauseBreakdown = () => {
      const list = Array.from(causeHoursMap.values()).sort(
        (a, b) => b.hours - a.hours,
      );
      const grandTotal = list.reduce((sum, item) => sum + item.hours, 0);
      return list.map((item) => ({
        ...item,
        percentage:
          grandTotal > 0 ? Math.round((item.hours / grandTotal) * 100) : 0,
      }));
    };

    if (actor.role === Role.VOLUNTEER) {
      const impact = await accumulateImpactRecords({ volunteerId: actor.id });
      const [activeParticipations, pendingVerifications, myParticipations] =
        await Promise.all([
          manager.count(ParticipationEntity, {
            where: { volunteerId: actor.id, status: "ACCEPTED" },
          }),
          manager.count(ParticipationEntity, {
            where: { volunteerId: actor.id, status: "PENDING_VERIFICATION" },
          }),
          manager.find(ParticipationEntity, {
            where: { volunteerId: actor.id },
            relations: [
              "application",
              "application.opportunity",
              "application.opportunity.organization",
              "application.request",
            ],
            order: { acceptedAt: "DESC" },
            take: 6,
          }),
        ]);

      const recentFeed = myParticipations.map((p) => {
        const opp = p.application?.opportunity;
        const req = p.application?.request;
        const title = opp?.title ?? req?.title ?? "Volunteer Activity";
        const source = opp
          ? (opp.organization?.name ?? "Organization")
          : "Community Requester";
        return {
          id: p.id,
          status: p.status,
          sourceType: opp ? "ORGANIZATION" : "COMMUNITY",
          title,
          subtitle:
            p.status === "VERIFIED"
              ? `${source} confirmed ${p.proposedHours ?? "activity"} hrs`
              : p.status === "PENDING_VERIFICATION"
                ? `Completion submitted (${p.proposedHours ?? "non-timed"} hrs) — awaiting review`
                : p.status === "ACCEPTED"
                  ? `Accepted by ${source} — ready to submit completion`
                  : `${p.status} · ${source}`,
          timestamp: (p.completedAt ?? p.acceptedAt).toISOString(),
        };
      });

      return {
        role: actor.role,
        displayName: profile?.displayName ?? actor.email,
        kpis: {
          totalVerifiedHours: impact.totalVerifiedHours,
          organizationVerifiedHours: impact.orgHours,
          communityVerifiedHours: impact.communityHours,
          selfReportedHours: impact.selfReportedHours,
          activeParticipations,
          pendingVerifications,
          sharingEnabled: profile?.sharingEnabled ?? false,
          shareToken: profile?.shareToken ?? null,
          publicRecordsCount: impact.publicRecordsCount,
        },
        monthlyHours: monthlyBuckets,
        causeBreakdown: formatCauseBreakdown(),
        recentFeed,
      };
    }

    if (actor.role === Role.ORGANIZATION) {
      const myOrgs = await manager.find(OrganizationEntity, {
        where: { ownerUserId: actor.id },
      });
      const orgIds = myOrgs.map((o) => o.id);

      let openOpportunities = 0;
      let pendingApplications = 0;
      let pendingVerifications = 0;
      let approvedVerificationsCount = 0;
      let totalApprovedHours = 0;

      const recentFeed: {
        id: string;
        status: string;
        sourceType: string;
        title: string;
        subtitle: string;
        timestamp: string;
      }[] = [];

      if (orgIds.length > 0) {
        const opps = await manager.find(OpportunityEntity, {
          where: { organizationId: In(orgIds) },
          relations: ["cause"],
        });
        const oppIds = opps.map((o) => o.id);
        openOpportunities = opps.filter((o) => o.status === "OPEN").length;

        if (oppIds.length > 0) {
          pendingApplications = await manager.count(ApplicationEntity, {
            where: { opportunityId: In(oppIds), status: "PENDING" },
          });

          const orgParticipations = await manager
            .createQueryBuilder(ParticipationEntity, "p")
            .innerJoinAndSelect("p.application", "app")
            .innerJoinAndSelect("app.opportunity", "opp")
            .leftJoinAndSelect("opp.cause", "cause")
            .where("app.opportunityId IN (:...oppIds)", { oppIds })
            .orderBy("p.completedAt", "DESC", "NULLS LAST")
            .addOrderBy("p.acceptedAt", "DESC")
            .getMany();

          pendingVerifications = orgParticipations.filter(
            (p) => p.status === "PENDING_VERIFICATION",
          ).length;

          const partIds = orgParticipations.map((p) => p.id);
          if (partIds.length > 0) {
            const verifications = await manager.find(VerificationEntity, {
              where: {
                participationId: In(partIds),
                status: "APPROVED",
              },
            });
            approvedVerificationsCount = verifications.length;
            const partMap = new Map(orgParticipations.map((p) => [p.id, p]));
            for (const v of verifications) {
              const hrs = Number(v.confirmedHours) || 0;
              totalApprovedHours += hrs;
              const p = partMap.get(v.participationId);
              const opp = p?.application?.opportunity;
              const dateKey = opp?.startsAt
                ? opp.startsAt.toISOString().slice(0, 7)
                : v.decidedAt.toISOString().slice(0, 7);
              const bucket = bucketMap.get(dateKey);
              if (bucket) {
                bucket.orgHours = Number((bucket.orgHours + hrs).toFixed(2));
              }
              if (opp?.cause) {
                const prev = causeHoursMap.get(opp.cause.id) ?? {
                  id: opp.cause.id,
                  name: opp.cause.name,
                  hours: 0,
                  count: 0,
                };
                prev.hours = Number((prev.hours + hrs).toFixed(2));
                prev.count += 1;
                causeHoursMap.set(opp.cause.id, prev);
              }
            }
          }

          const volIds = [
            ...new Set(orgParticipations.slice(0, 6).map((p) => p.volunteerId)),
          ];
          const volProfiles =
            volIds.length > 0
              ? await manager.findBy(ProfileEntity, { userId: In(volIds) })
              : [];
          const volMap = new Map(
            volProfiles.map((p) => [p.userId, p.displayName]),
          );

          for (const p of orgParticipations.slice(0, 6)) {
            recentFeed.push({
              id: p.id,
              status: p.status,
              sourceType: "ORGANIZATION",
              title: p.application?.opportunity?.title ?? "Opportunity",
              subtitle: `${volMap.get(p.volunteerId) ?? "Volunteer"} · ${p.status.replace(/_/g, " ")}${p.proposedHours ? ` (${p.proposedHours} hrs)` : ""}`,
              timestamp: (p.completedAt ?? p.acceptedAt).toISOString(),
            });
          }
        }
      }

      return {
        role: actor.role,
        displayName: profile?.displayName ?? actor.email,
        kpis: {
          totalOrganizations: myOrgs.length,
          approvedOrganizations: myOrgs.filter(
            (o) => o.approvalStatus === "APPROVED",
          ).length,
          pendingOrganizations: myOrgs.filter(
            (o) => o.approvalStatus === "PENDING",
          ).length,
          openOpportunities,
          pendingApplications,
          pendingVerifications,
          approvedVerificationsCount,
          totalApprovedHours: Number(totalApprovedHours.toFixed(2)),
        },
        monthlyHours: monthlyBuckets,
        causeBreakdown: formatCauseBreakdown(),
        recentFeed,
      };
    }

    // ADMINISTRATOR
    const impact = await accumulateImpactRecords({});
    const [
      pendingOrganizations,
      openFraudFlags,
      totalUsers,
      suspendedUsers,
      totalAuditLogs,
      approvedVerifications,
      recentAudits,
    ] = await Promise.all([
      manager.count(OrganizationEntity, {
        where: { approvalStatus: "PENDING" },
      }),
      manager.count(FraudFlagEntity, { where: { status: "OPEN" } }),
      manager.count(UserEntity),
      manager.count(UserEntity, { where: { status: "SUSPENDED" } }),
      manager.count(AuditLogEntity),
      manager.count(VerificationEntity, { where: { status: "APPROVED" } }),
      manager.find(AuditLogEntity, {
        order: { createdAt: "DESC" },
        take: 6,
      }),
    ]);

    const actorIds = [
      ...new Set(
        recentAudits
          .map((a) => a.actorId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const actorProfiles =
      actorIds.length > 0
        ? await manager.findBy(ProfileEntity, { userId: In(actorIds) })
        : [];
    const actorMap = new Map(
      actorProfiles.map((p) => [p.userId, p.displayName]),
    );

    const recentFeed = recentAudits.map((a) => ({
      id: a.id,
      status: a.action,
      sourceType: "ADMIN",
      title: a.action.replace(/_/g, " "),
      subtitle: `${(a.actorId ? actorMap.get(a.actorId) : null) ?? "Admin"} · ${a.targetType}${a.reason ? ` — ${a.reason}` : ""}`,
      timestamp: a.createdAt.toISOString(),
    }));

    return {
      role: actor.role,
      displayName: profile?.displayName ?? actor.email,
      kpis: {
        pendingOrganizations,
        openFraudFlags,
        totalUsers,
        activeUsers: totalUsers - suspendedUsers,
        suspendedUsers,
        totalAuditLogs,
        approvedVerifications,
        totalVerifiedHours: impact.totalVerifiedHours,
        organizationVerifiedHours: impact.orgHours,
        communityVerifiedHours: impact.communityHours,
      },
      monthlyHours: monthlyBuckets,
      causeBreakdown: formatCauseBreakdown(),
      recentFeed,
    };
  }
}
