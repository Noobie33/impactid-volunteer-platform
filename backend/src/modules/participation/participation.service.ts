import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, In, Repository } from "typeorm";
import {
  ParticipationEntity,
  type ParticipationStatus,
} from "./entities/participation.entity";
import { ApplicationEntity } from "@/modules/application/entities/application.entity";
import { OpportunityEntity } from "@/modules/opportunity/entities/opportunity.entity";
import { CommunityRequestEntity } from "@/modules/community-request/entities/community-request.entity";
import { FraudFlagEntity } from "@/modules/fraud-flag/entities/fraud-flag.entity";
import { ProfileEntity } from "@/modules/user/entities/profile.entity";
import { Role } from "@/common/enums/role.enum";
import { SubmitCompletionDto } from "./dto/participation.dto";

const MS_PER_HOUR = 3_600_000;

@Injectable()
export class ParticipationService {
  constructor(
    @InjectRepository(ParticipationEntity)
    private readonly participationRepo: Repository<ParticipationEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async submitCompletion(
    id: string,
    volunteerId: string,
    dto: SubmitCompletionDto,
  ): Promise<ParticipationEntity> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    try {
      const participation = await qr.manager.findOne(ParticipationEntity, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });

      if (!participation) {
        throw new NotFoundException("Participation record not found");
      }
      if (participation.volunteerId !== volunteerId) {
        throw new ForbiddenException(
          "Only the assigned volunteer can submit completion details",
        );
      }
      if (participation.status !== "ACCEPTED") {
        throw new ConflictException(
          `Participation is currently ${participation.status} and cannot be submitted for completion`,
        );
      }

      const app = await qr.manager.findOne(ApplicationEntity, {
        where: { id: participation.applicationId },
      });
      if (!app) {
        throw new NotFoundException("Linked application not found");
      }

      let isTimeBased = true;
      let maxAllowedHours = 0;
      let activityStartsAt: Date | null = null;
      let activityEndsAt: Date | null = null;

      if (app.opportunityId) {
        const opp = await qr.manager.findOne(OpportunityEntity, {
          where: { id: app.opportunityId },
        });
        if (!opp) {
          throw new NotFoundException("Linked opportunity not found");
        }
        isTimeBased = opp.isTimeBased;
        activityStartsAt = opp.startsAt;
        activityEndsAt = opp.endsAt;
        maxAllowedHours =
          (opp.endsAt.getTime() - opp.startsAt.getTime()) / MS_PER_HOUR;
      } else if (app.requestId) {
        const reqEntity = await qr.manager.findOne(CommunityRequestEntity, {
          where: { id: app.requestId },
        });
        if (!reqEntity) {
          throw new NotFoundException("Linked community request not found");
        }
        isTimeBased = reqEntity.isTimeBased;
        activityStartsAt = reqEntity.startsAt;
        activityEndsAt = reqEntity.endsAt;
        const scheduleDurationHours =
          (reqEntity.endsAt.getTime() - reqEntity.startsAt.getTime()) /
          MS_PER_HOUR;
        const elapsedSinceAcceptedHours =
          (Date.now() - participation.acceptedAt.getTime()) / MS_PER_HOUR;
        maxAllowedHours = Math.max(
          scheduleDurationHours,
          elapsedSinceAcceptedHours,
        );
      }

      if (!isTimeBased) {
        if (dto.proposedHours !== undefined && dto.proposedHours !== null) {
          throw new BadRequestException(
            "Non-time-based activities cannot record proposedHours",
          );
        }
        participation.proposedHours = null;
      } else {
        if (dto.proposedHours === undefined || dto.proposedHours <= 0) {
          throw new BadRequestException(
            "proposedHours (> 0) is required for time-based activities",
          );
        }
        if (dto.proposedHours > maxAllowedHours) {
          throw new BadRequestException(
            `proposedHours (${dto.proposedHours}) cannot exceed the maximum activity duration (${maxAllowedHours.toFixed(2)} hours)`,
          );
        }
        participation.proposedHours = dto.proposedHours.toFixed(2);
      }

      participation.completionNote = dto.completionNote;
      participation.completedAt = new Date();
      participation.status = "PENDING_VERIFICATION";

      const saved = await qr.manager.save(ParticipationEntity, participation);

      // Automated Fraud Flag detection (rapid completion & overlapping time windows)
      const completedTime = (saved.completedAt ?? new Date()).getTime();
      const minutesSinceAcceptance =
        (completedTime - saved.acceptedAt.getTime()) / 60_000;
      if (
        isTimeBased &&
        Number(dto.proposedHours ?? 0) >= 1 &&
        minutesSinceAcceptance < 5
      ) {
        await qr.manager.insert(FraudFlagEntity, {
          participationId: saved.id,
          ruleCode: "RAPID_COMPLETION",
          details: {
            minutesSinceAcceptance: Number(minutesSinceAcceptance.toFixed(2)),
            proposedHours: dto.proposedHours,
          },
          status: "OPEN",
        });
      }

      if (activityStartsAt && activityEndsAt) {
        const overlapping = await qr.manager
          .createQueryBuilder(ParticipationEntity, "other")
          .innerJoin("other.application", "otherApp")
          .leftJoin("otherApp.opportunity", "otherOpp")
          .leftJoin("otherApp.request", "otherReq")
          .where("other.volunteerId = :volunteerId", { volunteerId })
          .andWhere("other.id != :currentId", { currentId: saved.id })
          .andWhere("other.status IN (:...statuses)", {
            statuses: ["PENDING_VERIFICATION", "VERIFIED"],
          })
          .andWhere(
            "((otherOpp.id IS NOT NULL AND otherOpp.startsAt < :endsAt AND otherOpp.endsAt > :startsAt) OR (otherReq.id IS NOT NULL AND otherReq.startsAt < :endsAt AND otherReq.endsAt > :startsAt))",
            { startsAt: activityStartsAt, endsAt: activityEndsAt },
          )
          .getOne();

        if (overlapping) {
          await qr.manager.insert(FraudFlagEntity, {
            participationId: saved.id,
            ruleCode: "OVERLAPPING_TIME",
            details: {
              conflictingParticipationId: overlapping.id,
              windowStart: activityStartsAt.toISOString(),
              windowEnd: activityEndsAt.toISOString(),
            },
            status: "OPEN",
          });
        }
      }

      await qr.commitTransaction();
      return saved;
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  private async enrichParticipations(rows: ParticipationEntity[]) {
    const volunteerIds = [...new Set(rows.map((p) => p.volunteerId))];
    const profiles =
      volunteerIds.length > 0
        ? await this.dataSource.manager.findBy(ProfileEntity, {
            userId: In(volunteerIds),
          })
        : [];
    const profileMap = new Map(profiles.map((p) => [p.userId, p.displayName]));
    return rows.map((p) => ({
      ...p,
      volunteerDisplayName: profileMap.get(p.volunteerId) ?? "Volunteer",
    }));
  }

  async findIncoming(
    actorId: string,
    actorRole: string,
    query: { status?: ParticipationStatus; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));

    const qb = this.participationRepo
      .createQueryBuilder("p")
      .leftJoinAndSelect("p.application", "application")
      .leftJoinAndSelect("application.opportunity", "opportunity")
      .leftJoinAndSelect("opportunity.organization", "organization")
      .leftJoinAndSelect("opportunity.cause", "oppCause")
      .leftJoinAndSelect("application.request", "request")
      .leftJoinAndSelect("request.cause", "reqCause")
      .orderBy("p.completedAt", "DESC", "NULLS LAST")
      .addOrderBy("p.acceptedAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    if (actorRole !== Role.ADMINISTRATOR) {
      qb.andWhere(
        "(organization.ownerUserId = :actorId OR request.requesterId = :actorId)",
        { actorId },
      );
    }
    if (query.status) {
      qb.andWhere("p.status = :status", { status: query.status });
    }

    const [rows, total] = await qb.getManyAndCount();
    const data = await this.enrichParticipations(rows);
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findAll(query: {
    volunteerId?: string;
    opportunityId?: string;
    requestId?: string;
    status?: ParticipationStatus;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));

    const qb = this.participationRepo
      .createQueryBuilder("p")
      .leftJoinAndSelect("p.application", "application")
      .leftJoinAndSelect("application.opportunity", "opportunity")
      .leftJoinAndSelect("opportunity.organization", "organization")
      .leftJoinAndSelect("opportunity.cause", "oppCause")
      .leftJoinAndSelect("application.request", "request")
      .leftJoinAndSelect("request.cause", "reqCause")
      .orderBy("p.acceptedAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    if (query.volunteerId) {
      qb.andWhere("p.volunteerId = :volunteerId", {
        volunteerId: query.volunteerId,
      });
    }
    if (query.status) {
      qb.andWhere("p.status = :status", { status: query.status });
    }
    if (query.opportunityId) {
      qb.andWhere("application.opportunityId = :opportunityId", {
        opportunityId: query.opportunityId,
      });
    }
    if (query.requestId) {
      qb.andWhere("application.requestId = :requestId", {
        requestId: query.requestId,
      });
    }

    const [rows, total] = await qb.getManyAndCount();
    const data = await this.enrichParticipations(rows);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<ParticipationEntity> {
    const participation = await this.participationRepo.findOne({
      where: { id },
      relations: ["application"],
    });
    if (!participation) {
      throw new NotFoundException("Participation record not found");
    }
    return participation;
  }
}