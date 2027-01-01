import { ForbiddenException, NotFoundException } from "@nestjs/common";

import { validate } from "class-validator";

import { DataSource, Repository } from "typeorm";

import { ProfileEntity } from "@/modules/user/entities/profile.entity";

import { ImpactRecordEntity } from "@/modules/impact-passport/entities/impact-record.entity";

import { VerificationEntity } from "@/modules/verification/entities/verification.entity";

import { ParticipationEntity } from "@/modules/participation/entities/participation.entity";

import { ApplicationEntity } from "@/modules/application/entities/application.entity";

import { OpportunityEntity } from "@/modules/opportunity/entities/opportunity.entity";

import { PublicSharingService } from "./public-sharing.service";

import {

  UpdateRecordVisibilityDto,

  UpdateSharingSettingsDto,

} from "./dto/public-sharing.dto";
 
describe("PublicSharingService & Privacy Filtering", () => {

  let service: PublicSharingService;
 
  let profileRepo: { findOne: jest.Mock };

  let recordRepo: { find: jest.Mock };

  let queryRunner: {

    connect: jest.Mock;

    startTransaction: jest.Mock;

    commitTransaction: jest.Mock;

    rollbackTransaction: jest.Mock;

    release: jest.Mock;

    manager: {

      findOne: jest.Mock;

      save: jest.Mock;

    };

  };

  let dataSource: {

    createQueryRunner: jest.Mock;

    manager: { findOne: jest.Mock };

  };
 
  beforeEach(() => {

    profileRepo = { findOne: jest.fn() };

    recordRepo = { find: jest.fn() };
 
    queryRunner = {

      connect: jest.fn().mockResolvedValue(undefined),

      startTransaction: jest.fn().mockResolvedValue(undefined),

      commitTransaction: jest.fn().mockResolvedValue(undefined),

      rollbackTransaction: jest.fn().mockResolvedValue(undefined),

      release: jest.fn().mockResolvedValue(undefined),

      manager: {

        findOne: jest.fn(),

        save: jest.fn(async (_entity: unknown, record: unknown) => record),

      },

    };
 
    dataSource = {

      createQueryRunner: jest.fn(() => queryRunner),

      manager: { findOne: jest.fn().mockResolvedValue(null) },

    };
 
    service = new PublicSharingService(

      profileRepo as unknown as Repository<ProfileEntity>,

      recordRepo as unknown as Repository<ImpactRecordEntity>,

      dataSource as unknown as DataSource,

    );

  });
 
  describe("DTO Validation", () => {

    it("accepts boolean values on UpdateSharingSettingsDto and rejects non-booleans", async () => {

      const enabledDto = new UpdateSharingSettingsDto();

      enabledDto.sharingEnabled = true;

      expect(await validate(enabledDto)).toHaveLength(0);
 
      const disabledDto = new UpdateSharingSettingsDto();

      disabledDto.sharingEnabled = false;

      expect(await validate(disabledDto)).toHaveLength(0);
 
      const invalidDto = new UpdateSharingSettingsDto();

      (invalidDto as unknown as { sharingEnabled: string }).sharingEnabled =

        "yes";

      const errors = await validate(invalidDto);

      expect(errors.length).toBeGreaterThan(0);

      expect(errors[0].property).toBe("sharingEnabled");

    });
 
    it("allows only PUBLIC or PRIVATE on UpdateRecordVisibilityDto", async () => {

      const publicDto = new UpdateRecordVisibilityDto();

      publicDto.visibility = "PUBLIC";

      expect(await validate(publicDto)).toHaveLength(0);
 
      const privateDto = new UpdateRecordVisibilityDto();

      privateDto.visibility = "PRIVATE";

      expect(await validate(privateDto)).toHaveLength(0);
 
      const invalidDto = new UpdateRecordVisibilityDto();

      (invalidDto as unknown as { visibility: string }).visibility = "UNLISTED";

      const errors = await validate(invalidDto);

      expect(errors.length).toBeGreaterThan(0);

      expect(errors[0].property).toBe("visibility");

    });

  });
 
  describe("getSharingSettings()", () => {

    it("throws NotFoundException when profile does not exist", async () => {

      profileRepo.findOne.mockResolvedValue(null);
 
      await expect(service.getSharingSettings("missing-user")).rejects.toThrow(

        NotFoundException,

      );

    });
 
    it("returns current sharing status and publicPassportPath", async () => {

      profileRepo.findOne.mockResolvedValue({

        userId: "vol-1",

        displayName: "Emran Ahmed",

        sharingEnabled: true,

        shareToken: "550e8400-e29b-41d4-a716-446655440099",

      });
 
      const result = await service.getSharingSettings("vol-1");

      expect(result).toEqual({

        userId: "vol-1",

        displayName: "Emran Ahmed",

        sharingEnabled: true,

        shareToken: "550e8400-e29b-41d4-a716-446655440099",

        publicPassportPath:

          "/public-sharing/passport/550e8400-e29b-41d4-a716-446655440099",

      });

    });

  });
 
  describe("updateSharingSettings() & rotateShareToken()", () => {

    it("updates sharingEnabled inside a transaction and commits", async () => {

      queryRunner.manager.findOne.mockResolvedValue({

        userId: "vol-1",

        displayName: "Emran Ahmed",

        sharingEnabled: false,

        shareToken: "tok-1",

      });
 
      const result = await service.updateSharingSettings("vol-1", {

        sharingEnabled: true,

      });
 
      expect(result.sharingEnabled).toBe(true);

      expect(queryRunner.manager.save).toHaveBeenCalledTimes(1);

      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);

      expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();

      expect(queryRunner.release).toHaveBeenCalledTimes(1);

    });
 
    it("rotates shareToken to a new UUID and rolls back when profile is missing", async () => {

      queryRunner.manager.findOne.mockResolvedValueOnce(null);
 
      await expect(service.rotateShareToken("missing-user")).rejects.toThrow(

        NotFoundException,

      );

      expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);

      expect(queryRunner.release).toHaveBeenCalledTimes(1);
 
      queryRunner.manager.findOne.mockResolvedValueOnce({

        userId: "vol-1",

        sharingEnabled: true,

        shareToken: "old-token",

      });
 
      const rotated = await service.rotateShareToken("vol-1");

      expect(rotated.shareToken).not.toBe("old-token");

      expect(rotated.shareToken).toMatch(

        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,

      );

      expect(rotated.publicPassportPath).toBe(

        `/public-sharing/passport/${rotated.shareToken}`,

      );

      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);

    });

  });
 
  describe("updateRecordVisibility()", () => {

    it("throws NotFoundException and rolls back when impact record is missing", async () => {

      queryRunner.manager.findOne.mockResolvedValue(null);
 
      await expect(

        service.updateRecordVisibility("rec-missing", "vol-1", {

          visibility: "PUBLIC",

        }),

      ).rejects.toThrow(NotFoundException);
 
      expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);

      expect(queryRunner.release).toHaveBeenCalledTimes(1);

    });
 
    it("throws ForbiddenException when editing another volunteer's record", async () => {

      queryRunner.manager.findOne.mockResolvedValue({

        id: "rec-1",

        volunteerId: "other-vol",

        visibility: "PRIVATE",

      });
 
      await expect(

        service.updateRecordVisibility("rec-1", "vol-1", {

          visibility: "PUBLIC",

        }),

      ).rejects.toThrow(ForbiddenException);
 
      expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);

      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();

      expect(queryRunner.release).toHaveBeenCalledTimes(1);

    });
 
    it("updates visibility for the record owner and commits", async () => {

      queryRunner.manager.findOne.mockResolvedValue({

        id: "rec-1",

        volunteerId: "vol-1",

        visibility: "PRIVATE",

      });
 
      const saved = await service.updateRecordVisibility("rec-1", "vol-1", {

        visibility: "PUBLIC",

      });
 
      expect(saved.visibility).toBe("PUBLIC");

      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);

      expect(queryRunner.release).toHaveBeenCalledTimes(1);

    });

  });
 
  describe("getPublicPassportByToken()", () => {

    it("throws NotFoundException when token is invalid", async () => {

      profileRepo.findOne.mockResolvedValue(null);
 
      await expect(

        service.getPublicPassportByToken("invalid-token"),

      ).rejects.toThrow(NotFoundException);

    });
 
    it("throws NotFoundException when public sharing is disabled", async () => {

      profileRepo.findOne.mockResolvedValue({

        userId: "vol-1",

        displayName: "Emran Ahmed",

        sharingEnabled: false,

        shareToken: "tok-disabled",

      });
 
      await expect(

        service.getPublicPassportByToken("tok-disabled"),

      ).rejects.toThrow(NotFoundException);

    });
 
    it("queries only PUBLIC records, masks community requester details, and excludes self-reported and revoked entries from verified totals", async () => {

      profileRepo.findOne.mockResolvedValue({

        userId: "vol-1",

        displayName: "Emran Ahmed",

        bio: "Community volunteer",

        sharingEnabled: true,

        shareToken: "tok-public",

      });
 
      const verificationsById: Record<string, Partial<VerificationEntity>> = {

        "ver-org": {

          id: "ver-org",

          confirmedHours: "4.5" as unknown as number,

          participationId: "part-org",

          reason: null,

        },

        "ver-comm": {

          id: "ver-comm",

          confirmedHours: "2.25" as unknown as number,

          participationId: "part-comm",

          reason: null,

        },

        "ver-rev": {

          id: "ver-rev",

          confirmedHours: "5" as unknown as number,

          participationId: "part-org",

          reason: "Duplicate entry",

        },

      };
 
      const participationsById: Record<string, Partial<ParticipationEntity>> = {

        "part-org": { id: "part-org", applicationId: "app-org" },

        "part-comm": { id: "part-comm", applicationId: "app-comm" },

      };
 
      const applicationsById: Record<string, Partial<ApplicationEntity>> = {

        "app-org": { id: "app-org", opportunityId: "opp-1", requestId: null },

        "app-comm": { id: "app-comm", opportunityId: null, requestId: "req-1" },

      };
 
      const opportunitiesById: Record<string, Record<string, unknown>> = {

        "opp-1": {

          id: "opp-1",

          organization: { name: "Dhaka Relief Org" },

          skills: [{ id: "skill-1", name: "First Aid" }],

        },

      };
 
      dataSource.manager.findOne.mockImplementation(

        async (entity: unknown, options: { where?: { id?: string } }) => {

          const id = options?.where?.id ?? "";

          if (entity === VerificationEntity) return verificationsById[id] ?? null;

          if (entity === ParticipationEntity) return participationsById[id] ?? null;

          if (entity === ApplicationEntity) return applicationsById[id] ?? null;

          if (entity === OpportunityEntity) return opportunitiesById[id] ?? null;

          return null;

        },

      );
 
      recordRepo.find.mockResolvedValue([

        {

          id: "rec-org",

          title: "Riverbank Clean-Up",

          activityDate: "2026-12-01",

          sourceType: "ORGANIZATION_VERIFIED",

          status: "ACTIVE",

          verificationId: "ver-org",

          verification: null,

          cause: { id: "cause-env", name: "Environment" },

          selfReportedHours: null,

        },

        {

          id: "rec-comm",

          title: "Elder Grocery Delivery",

          activityDate: "2026-12-05",

          sourceType: "COMMUNITY_VERIFIED",

          status: "ACTIVE",

          verificationId: "ver-comm",

          verification: null,

          cause: { id: "cause-comm", name: "Community Aid" },

          selfReportedHours: null,

        },

        {

          id: "rec-self",

          title: "Self-Logged Tutoring",

          activityDate: "2026-12-07",

          sourceType: "SELF_REPORTED",

          status: "ACTIVE",

          verificationId: null,

          verification: null,

          cause: { id: "cause-edu", name: "Education" },

          selfReportedHours: "3",

        },

        {

          id: "rec-rev",

          title: "Revoked Blood Drive",

          activityDate: "2026-11-20",

          sourceType: "ORGANIZATION_VERIFIED",

          status: "REVOKED",

          verificationId: "ver-rev",

          verification: null,

          cause: { id: "cause-health", name: "Health" },

          selfReportedHours: null,

        },

      ]);
 
      const result = await service.getPublicPassportByToken("tok-public");
 
      expect(recordRepo.find).toHaveBeenCalledWith(

        expect.objectContaining({

          where: expect.objectContaining({

            volunteerId: "vol-1",

            visibility: "PUBLIC",

          }),

        }),

      );
 
      // Private-equivalent, self-reported, and revoked records are excluded from verified totals

      expect(result.verifiedSummary).toEqual({

        visibleVerifiedActivityCount: 2,

        organizationVerifiedHours: 4.5,

        communityVerifiedHours: 2.25,

        totalVisibleVerifiedHours: 6.75,

      });
 
      
       expect(result.causes.map((c) => c.name).sort()).toEqual([
        "Community Aid",
        "Environment",
      ]);
      

      expect(result.skills).toEqual([{ id: "skill-1", name: "First Aid" }]);
 
      const orgItem = result.records.find((r) => r.id === "rec-org");

      const commItem = result.records.find((r) => r.id === "rec-comm");

      const selfItem = result.records.find((r) => r.id === "rec-self");

      const revokedItem = result.records.find((r) => r.id === "rec-rev");
 
      expect(orgItem?.confirmingSource).toBe("Dhaka Relief Org");

      expect(orgItem?.confirmedHours).toBe(4.5);
 
      // Community requester personal contact details are never exposed

      expect(commItem?.confirmingSource).toBe("Verified Community Requester");

      expect(commItem?.confirmedHours).toBe(2.25);
 
      expect(selfItem?.confirmedHours).toBeNull();

      expect(selfItem?.selfReportedHours).toBe(3);
 
      expect(revokedItem?.confirmedHours).toBeNull();

      expect(revokedItem?.revocationOrDecisionNote).toBe("Duplicate entry");
 
      // Volunteer object contains only safe public fields (no email/passwordHash)

      expect(result.volunteer).toEqual({

        displayName: "Emran Ahmed",

        bio: "Community volunteer",

      });

    });

  });

});
 