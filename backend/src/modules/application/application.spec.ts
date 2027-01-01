import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { validate } from "class-validator";
import { DataSource, Repository } from "typeorm";
import { Role } from "@/common/enums/role.enum";
import { OpportunityEntity } from "@/modules/opportunity/entities/opportunity.entity";
import { CommunityRequestEntity } from "@/modules/community-request/entities/community-request.entity";
import { OrganizationEntity } from "@/modules/organization/entities/organization.entity";
import { ParticipationEntity } from "@/modules/participation/entities/participation.entity";
import { ApplicationService } from "./application.service";
import { ApplicationEntity } from "./entities/application.entity";
import {
  CreateApplicationDto,
  ReviewApplicationDto,
} from "./dto/application.dto";

describe("ApplicationService & Application DTO Rules", () => {
  let service: ApplicationService;

  let applicationRepo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
  };
  let opportunityRepo: { findOne: jest.Mock };
  let requestRepo: { findOne: jest.Mock };
  let organizationRepo: { findOne: jest.Mock };
  let queryRunner: {
    connect: jest.Mock;
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
    release: jest.Mock;
    manager: {
      findOne: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      save: jest.Mock;
    };
  };
  let dataSource: {
    createQueryRunner: jest.Mock;
    manager: { findBy: jest.Mock };
  };

  beforeEach(() => {
    applicationRepo = {
      findOne: jest.fn(),
      create: jest.fn((input: Partial<ApplicationEntity>) => ({
        id: "app-1",
        appliedAt: new Date(),
        ...input,
      })),
      save: jest.fn(async (entity: ApplicationEntity) => entity),
      findAndCount: jest.fn(),
    };

    opportunityRepo = { findOne: jest.fn() };
    requestRepo = { findOne: jest.fn() };
    organizationRepo = { findOne: jest.fn() };

    queryRunner = {
      connect: jest.fn().mockResolvedValue(undefined),
      startTransaction: jest.fn().mockResolvedValue(undefined),
      commitTransaction: jest.fn().mockResolvedValue(undefined),
      rollbackTransaction: jest.fn().mockResolvedValue(undefined),
      release: jest.fn().mockResolvedValue(undefined),
      manager: {
        findOne: jest.fn(),
        count: jest.fn(),
        create: jest.fn((_entity: unknown, input: Record<string, unknown>) => ({
          id: "part-1",
          ...input,
        })),
        save: jest.fn(async (_entity: unknown, record: unknown) => record),
      },
    };

    dataSource = {
      createQueryRunner: jest.fn(() => queryRunner),
      manager: { findBy: jest.fn().mockResolvedValue([]) },
    };

    service = new ApplicationService(
      applicationRepo as unknown as Repository<ApplicationEntity>,
      opportunityRepo as unknown as Repository<OpportunityEntity>,
      requestRepo as unknown as Repository<CommunityRequestEntity>,
      organizationRepo as unknown as Repository<OrganizationEntity>,
      dataSource as unknown as DataSource,
    );
  });

  describe("DTO Validation", () => {
    it("accepts a valid UUID opportunityId on CreateApplicationDto", async () => {
      const dto = new CreateApplicationDto();
      dto.opportunityId = "550e8400-e29b-41d4-a716-446655440010";

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it("rejects an invalid non-UUID opportunityId on CreateApplicationDto", async () => {
      const dto = new CreateApplicationDto();
      dto.opportunityId = "not-a-uuid";

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe("opportunityId");
    });

    it("allows ACCEPTED/REJECTED and rejects invalid statuses on ReviewApplicationDto", async () => {
      const validDto = new ReviewApplicationDto();
      validDto.status = "ACCEPTED";
      expect(await validate(validDto)).toHaveLength(0);

      const invalidDto = new ReviewApplicationDto();
      (invalidDto as unknown as { status: string }).status = "PENDING";
      const errors = await validate(invalidDto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].property).toBe("status");
    });
  });

  describe("apply()", () => {
    it("throws BadRequestException when neither opportunityId nor requestId is provided", async () => {
      await expect(service.apply("vol-1", {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it("throws BadRequestException when both opportunityId and requestId are provided", async () => {
      await expect(
        service.apply("vol-1", {
          opportunityId: "550e8400-e29b-41d4-a716-446655440010",
          requestId: "550e8400-e29b-41d4-a716-446655440020",
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it("throws NotFoundException when target opportunity does not exist", async () => {
      opportunityRepo.findOne.mockResolvedValue(null);

      await expect(
        service.apply("vol-1", { opportunityId: "opp-missing" }),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws ConflictException when opportunity is not OPEN", async () => {
      opportunityRepo.findOne.mockResolvedValue({
        id: "opp-1",
        status: "CLOSED",
        organizationId: "org-1",
      });

      await expect(
        service.apply("vol-1", { opportunityId: "opp-1" }),
      ).rejects.toThrow(ConflictException);
    });

    it("throws ForbiddenException when organization owner applies to their own opportunity", async () => {
      opportunityRepo.findOne.mockResolvedValue({
        id: "opp-1",
        status: "OPEN",
        organizationId: "org-1",
      });
      organizationRepo.findOne.mockResolvedValue({
        id: "org-1",
        ownerUserId: "vol-1",
      });

      await expect(
        service.apply("vol-1", { opportunityId: "opp-1" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("throws ConflictException on duplicate application to the same opportunity", async () => {
      opportunityRepo.findOne.mockResolvedValue({
        id: "opp-1",
        status: "OPEN",
        organizationId: "org-1",
      });
      organizationRepo.findOne.mockResolvedValue({
        id: "org-1",
        ownerUserId: "org-owner",
      });
      applicationRepo.findOne.mockResolvedValue({ id: "existing-app" });

      await expect(
        service.apply("vol-1", { opportunityId: "opp-1" }),
      ).rejects.toThrow(ConflictException);
    });

    it("creates a PENDING application for a valid OPEN opportunity", async () => {
      opportunityRepo.findOne.mockResolvedValue({
        id: "opp-1",
        status: "OPEN",
        organizationId: "org-1",
      });
      organizationRepo.findOne.mockResolvedValue({
        id: "org-1",
        ownerUserId: "org-owner",
      });
      applicationRepo.findOne.mockResolvedValue(null);

      const saved = await service.apply("vol-1", { opportunityId: "opp-1" });

      expect(saved.status).toBe("PENDING");
      expect(saved.volunteerId).toBe("vol-1");
      expect(saved.opportunityId).toBe("opp-1");
      expect(saved.requestId).toBeNull();
      expect(applicationRepo.save).toHaveBeenCalledTimes(1);
    });

    it("throws ForbiddenException when a user applies to their own community request", async () => {
      requestRepo.findOne.mockResolvedValue({
        id: "req-1",
        status: "OPEN",
        requesterId: "vol-1",
      });

      await expect(
        service.apply("vol-1", { requestId: "req-1" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("creates a PENDING application for a valid OPEN community request", async () => {
      requestRepo.findOne.mockResolvedValue({
        id: "req-1",
        status: "OPEN",
        requesterId: "requester-2",
      });
      applicationRepo.findOne.mockResolvedValue(null);

      const saved = await service.apply("vol-1", { requestId: "req-1" });

      expect(saved.status).toBe("PENDING");
      expect(saved.opportunityId).toBeNull();
      expect(saved.requestId).toBe("req-1");
    });
  });

  describe("withdraw()", () => {
    it("throws ForbiddenException when withdrawing another volunteer's application", async () => {
      applicationRepo.findOne.mockResolvedValue({
        id: "app-1",
        volunteerId: "other-vol",
        status: "PENDING",
      });

      await expect(service.withdraw("app-1", "vol-1")).rejects.toThrow(
        ForbiddenException,
      );
    });

    it("throws ConflictException when application is no longer PENDING", async () => {
      applicationRepo.findOne.mockResolvedValue({
        id: "app-1",
        volunteerId: "vol-1",
        status: "ACCEPTED",
      });

      await expect(service.withdraw("app-1", "vol-1")).rejects.toThrow(
        ConflictException,
      );
    });

    it("marks a PENDING application as WITHDRAWN for its owner", async () => {
      applicationRepo.findOne.mockResolvedValue({
        id: "app-1",
        volunteerId: "vol-1",
        status: "PENDING",
      });

      const result = await service.withdraw("app-1", "vol-1");
      expect(result.status).toBe("WITHDRAWN");
      expect(applicationRepo.save).toHaveBeenCalledTimes(1);
    });
  });

  describe("reviewApplication()", () => {
    it("throws ConflictException and rolls back when opportunity capacity is full", async () => {
      queryRunner.manager.findOne
        .mockResolvedValueOnce({
          id: "app-1",
          volunteerId: "vol-1",
          opportunityId: "opp-1",
          requestId: null,
          status: "PENDING",
        })
        .mockResolvedValueOnce({
          id: "opp-1",
          organizationId: "org-1",
          capacity: 2,
        })
        .mockResolvedValueOnce({
          id: "org-1",
          ownerUserId: "org-owner",
        });
      queryRunner.manager.count.mockResolvedValueOnce(2);

      await expect(
        service.reviewApplication("app-1", "org-owner", Role.VOLUNTEER, {
          status: "ACCEPTED",
        }),
      ).rejects.toThrow(ConflictException);

      expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalledTimes(1);
    });

    it("throws ForbiddenException when an unauthorized user tries to review an opportunity application", async () => {
      queryRunner.manager.findOne
        .mockResolvedValueOnce({
          id: "app-1",
          volunteerId: "vol-1",
          opportunityId: "opp-1",
          requestId: null,
          status: "PENDING",
        })
        .mockResolvedValueOnce({
          id: "opp-1",
          organizationId: "org-1",
          capacity: 10,
        })
        .mockResolvedValueOnce({
          id: "org-1",
          ownerUserId: "org-owner",
        });

      await expect(
        service.reviewApplication("app-1", "random-user", Role.VOLUNTEER, {
          status: "ACCEPTED",
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);
      expect(queryRunner.release).toHaveBeenCalledTimes(1);
    });

    it("accepts a PENDING application within capacity, creates a ParticipationEntity, and commits", async () => {
      queryRunner.manager.findOne
        .mockResolvedValueOnce({
          id: "app-1",
          volunteerId: "vol-1",
          opportunityId: "opp-1",
          requestId: null,
          status: "PENDING",
        })
        .mockResolvedValueOnce({
          id: "opp-1",
          organizationId: "org-1",
          capacity: 5,
        })
        .mockResolvedValueOnce({
          id: "org-1",
          ownerUserId: "org-owner",
        });
      queryRunner.manager.count.mockResolvedValueOnce(2);

      const result = await service.reviewApplication(
        "app-1",
        "org-owner",
        Role.ADMINISTRATOR,
        { status: "ACCEPTED" },
      );

      expect(result.application.status).toBe("ACCEPTED");
      expect(result.participation).not.toBeNull();
      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        ParticipationEntity,
        expect.objectContaining({
          applicationId: "app-1",
          volunteerId: "vol-1",
          status: "ACCEPTED",
        }),
      );
      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);
      expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalledTimes(1);
    });

    it("rejects a community request offer without creating a participation record", async () => {
      queryRunner.manager.findOne
        .mockResolvedValueOnce({
          id: "app-2",
          volunteerId: "vol-1",
          opportunityId: null,
          requestId: "req-1",
          status: "PENDING",
        })
        .mockResolvedValueOnce({
          id: "req-1",
          requesterId: "req-owner",
        });

      const result = await service.reviewApplication(
        "app-2",
        "req-owner",
        Role.VOLUNTEER,
        { status: "REJECTED" },
      );

      expect(result.application.status).toBe("REJECTED");
      expect(result.participation).toBeNull();
      expect(queryRunner.manager.create).not.toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);
      expect(queryRunner.release).toHaveBeenCalledTimes(1);
    });
  });
});