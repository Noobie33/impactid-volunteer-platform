import "reflect-metadata";
import * as dotenv from "dotenv";
dotenv.config();

import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { dataSourceOptions } from "./config/database.config";
import { Role } from "./common/enums/role.enum";
import { UserEntity } from "./modules/user/entities/user.entity";
import { ProfileEntity } from "./modules/user/entities/profile.entity";
import { CauseEntity } from "./modules/cause/entities/cause.entity";
import { SkillEntity } from "./modules/skill/entities/skill.entity";
import { OrganizationEntity } from "./modules/organization/entities/organization.entity";
import { OpportunityEntity } from "./modules/opportunity/entities/opportunity.entity";
import { CommunityRequestEntity } from "./modules/community-request/entities/community-request.entity";
import { ApplicationEntity } from "./modules/application/entities/application.entity";
import { ParticipationEntity } from "./modules/participation/entities/participation.entity";
import { VerificationEntity } from "./modules/verification/entities/verification.entity";
import { ImpactRecordEntity } from "./modules/impact-passport/entities/impact-record.entity";
import { FraudFlagEntity } from "./modules/fraud-flag/entities/fraud-flag.entity";
import { AuditLogEntity } from "./modules/audit-log/entities/audit-log.entity";

const DEMO_SHARE_TOKEN = "cb5a43c5-5ed4-4888-b185-8957ebe7467d";

function daysOffset(days: number, hourUtc = 8): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d;
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 3_600_000);
}

async function seed() {
  const isRefresh = process.argv.includes("--refresh");
  const ds = new DataSource({
    ...dataSourceOptions,
    entities: [
      UserEntity,
      ProfileEntity,
      CauseEntity,
      SkillEntity,
      OrganizationEntity,
      OpportunityEntity,
      CommunityRequestEntity,
      ApplicationEntity,
      ParticipationEntity,
      VerificationEntity,
      ImpactRecordEntity,
      FraudFlagEntity,
      AuditLogEntity,
    ],
  });

  await ds.initialize();
  console.log("[Seeder] Connected to PostgreSQL.");

  try {
    await ds.transaction(async (m) => {
      const existingAdmin = await m.findOne(UserEntity, {
        where: { email: "admin@impactid.org" },
      });

      if (existingAdmin && !isRefresh) {
        console.log(
          "[Seeder] Demo seed data already exists. Pass --refresh to wipe and re-seed.",
        );
        return;
      }

      if (isRefresh) {
        console.log("[Seeder] --refresh detected: truncating tables...");
        await m.query(`
          TRUNCATE TABLE
            audit_logs,
            fraud_flags,
            impact_records,
            verifications,
            participations,
            applications,
            community_requests,
            opportunity_skills,
            opportunities,
            organizations,
            skills,
            causes,
            profiles,
            users
          RESTART IDENTITY CASCADE;
        `);
      }

      // 1. Users & Profiles
      const [adminPass, orgPass, volPass] = await Promise.all([
        bcrypt.hash("Admin@1234", 10),
        bcrypt.hash("Org@1234", 10),
        bcrypt.hash("Volunteer@1234", 10),
      ]);

      const admin = await m.save(
        m.create(UserEntity, {
          email: "admin@impactid.org",
          passwordHash: adminPass,
          role: Role.ADMINISTRATOR,
          status: "ACTIVE",
        }),
      );
      const orgOwner = await m.save(
        m.create(UserEntity, {
          email: "org@greenearth.org",
          passwordHash: orgPass,
          role: Role.ORGANIZATION,
          status: "ACTIVE",
        }),
      );
      const orgOwner2 = await m.save(
        m.create(UserEntity, {
          email: "coastal@hopebd.org",
          passwordHash: orgPass,
          role: Role.ORGANIZATION,
          status: "ACTIVE",
        }),
      );
      const intisar = await m.save(
        m.create(UserEntity, {
          email: "intisar@impactid.org",
          passwordHash: volPass,
          role: Role.VOLUNTEER,
          status: "ACTIVE",
        }),
      );
      const emran = await m.save(
        m.create(UserEntity, {
          email: "emran@impactid.org",
          passwordHash: volPass,
          role: Role.VOLUNTEER,
          status: "ACTIVE",
        }),
      );
      const nadia = await m.save(
        m.create(UserEntity, {
          email: "nadia@impactid.org",
          passwordHash: volPass,
          role: Role.VOLUNTEER,
          status: "ACTIVE",
        }),
      );

      await m.save(ProfileEntity, [
        m.create(ProfileEntity, {
          userId: admin.id,
          displayName: "Shazzad Hossain Setu",
          bio: "Platform Administrator & Trust Governance Lead at ImpactID.",
          sharingEnabled: false,
        }),
        m.create(ProfileEntity, {
          userId: orgOwner.id,
          displayName: "Umme Fahmida Sultana",
          bio: "Program Coordinator for Green Earth Bangladesh and AIUB sustainability initiatives.",
          sharingEnabled: false,
        }),
        m.create(ProfileEntity, {
          userId: orgOwner2.id,
          displayName: "Tariqul Islam",
          bio: "Community director at Sundarbans Coastal Care.",
          sharingEnabled: false,
        }),
        m.create(ProfileEntity, {
          userId: intisar.id,
          displayName: "Intisar Jaman Chowdhoury",
          bio: "CS Undergraduate at AIUB. Active in campus sustainability, flood relief logistics, and STEM tutoring.",
          sharingEnabled: true,
          shareToken: DEMO_SHARE_TOKEN,
        }),
        m.create(ProfileEntity, {
          userId: emran.id,
          displayName: "Emran Ahmed Tanzim",
          bio: "Volunteer mentor passionate about climate action and rural digital literacy.",
          sharingEnabled: true,
        }),
        m.create(ProfileEntity, {
          userId: nadia.id,
          displayName: "Nadia Rahman",
          bio: "Youth healthcare & campus waste-sorting volunteer.",
          sharingEnabled: false,
        }),
      ]);

      // 2. Causes & Skills
      const causeNames = [
        "Environment & Climate",
        "Education & Tutoring",
        "Healthcare & Blood Relief",
        "Disaster Response",
        "Community Care",
        "Digital Literacy",
      ];
      const causes = await m.save(
        CauseEntity,
        causeNames.map((name) => m.create(CauseEntity, { name, isActive: true })),
      );
      const [cEnv, cEdu, cHealth, cDisaster, cCare, cDigital] = causes;

      const skillNames = [
        "Waste Sorting",
        "Teamwork",
        "Leadership",
        "Coordination",
        "Teaching",
        "Mentoring",
        "First Aid",
        "Event Operations",
      ];
      const skills = await m.save(
        SkillEntity,
        skillNames.map((name) => m.create(SkillEntity, { name, isActive: true })),
      );
      const [sWaste, sTeam, sLead, sCoord, sTeach, sMentor, sAid, sEvent] =
        skills;

      // 3. Organizations (2 APPROVED, 2 PENDING for Admin Queue)
      const orgGreenEarth = await m.save(
        m.create(OrganizationEntity, {
          ownerUserId: orgOwner.id,
          name: "Green Earth Bangladesh",
          description:
            "Youth-led environmental organization organizing river clean-ups, urban tree planting, and recycling education across Dhaka.",
          approvalStatus: "APPROVED",
          approvedById: admin.id,
          approvedAt: daysOffset(-90),
        }),
      );
      const orgAlorPathshala = await m.save(
        m.create(OrganizationEntity, {
          ownerUserId: orgOwner.id,
          name: "Alor Pathshala Foundation",
          description:
            "Community education initiative offering free weekend STEM tutoring and exam preparation for underprivileged SSC & HSC students.",
          approvalStatus: "APPROVED",
          approvedById: admin.id,
          approvedAt: daysOffset(-75),
        }),
      );
      const orgBloodNet = await m.save(
        m.create(OrganizationEntity, {
          ownerUserId: orgOwner.id,
          name: "Dhaka Youth Blood Network",
          description:
            "Campus blood donation logistics, donor coordination, and emergency hospital support volunteers.",
          approvalStatus: "PENDING",
          approvedById: null,
          approvedAt: null,
        }),
      );
      const orgCoastal = await m.save(
        m.create(OrganizationEntity, {
          ownerUserId: orgOwner2.id,
          name: "Sundarbans Coastal Care",
          description:
            "Youth mangrove restoration, cyclone preparedness training, and coastal climate resilience workshops.",
          approvalStatus: "PENDING",
          approvedById: null,
          approvedAt: null,
        }),
      );

      // 4. Opportunities (past verified + recent pending + upcoming open!)
      const oppPast1Start = daysOffset(-48, 8);
      const oppPast1 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgGreenEarth.id,
          causeId: cEnv.id,
          title: "Buriganga Riverbank Plastic Recovery Drive",
          description:
            "Collected and sorted recyclable plastic waste along Sadarghat riverbank with safety gear and municipal disposal coordination.",
          location: "Sadarghat, Dhaka",
          startsAt: oppPast1Start,
          endsAt: addHours(oppPast1Start, 6),
          capacity: 25,
          isTimeBased: true,
          status: "CLOSED",
          skills: [sWaste, sTeam],
        }),
      );

      const oppPast2Start = daysOffset(-24, 9);
      const oppPast2 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgGreenEarth.id,
          causeId: cEnv.id,
          title: "Campus Zero-Plastic Awareness & Sorting",
          description:
            "Organized campus collection booths and trained incoming student volunteers on plastic sorting and composting categories.",
          location: "AIUB Permanent Campus, Kuratoli",
          startsAt: oppPast2Start,
          endsAt: addHours(oppPast2Start, 5),
          capacity: 20,
          isTimeBased: true,
          status: "CLOSED",
          skills: [sLead, sCoord, sWaste],
        }),
      );

      const oppPast3Start = daysOffset(-12, 10);
      const oppPast3 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgAlorPathshala.id,
          causeId: cEdu.id,
          title: "SSC Mathematics & Physics Revision Camp",
          description:
            "Mentored grade-10 scholarship candidates through hands-on geometry, algebra, and mechanics problem sets.",
          location: "Dhanmondi 15, Dhaka",
          startsAt: oppPast3Start,
          endsAt: addHours(oppPast3Start, 4),
          capacity: 15,
          isTimeBased: true,
          status: "CLOSED",
          skills: [sTeach, sMentor],
        }),
      );

      // Recent active drive (started yesterday, ends later today / ended recently) for live Verification Queue & Completion demo!
      const oppRecentStart = daysOffset(-2, 8);
      const oppRecent = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgGreenEarth.id,
          causeId: cEnv.id,
          title: "Weekend Hatirjheel Lakeside Clean-Up Drive",
          description:
            "Join 25 volunteers to clear floating waste around Hatirjheel walkways and segregate recyclables with local ward coordinators.",
          location: "Hatirjheel, Dhaka",
          startsAt: oppRecentStart,
          endsAt: addHours(oppRecentStart, 6),
          capacity: 25,
          isTimeBased: true,
          status: "OPEN",
          skills: [sWaste, sTeam, sCoord],
        }),
      );

      // Upcoming OPEN opportunities for public browsing & live applications
      const oppOpen1Start = daysOffset(5, 8);
      const oppOpen1 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgGreenEarth.id,
          causeId: cEnv.id,
          title: "Urban Rooftop Tree Plantation Sprint",
          description:
            "Help install 120 native saplings across community school rooftops in Uttara with watering schedules and soil prep.",
          location: "Uttara Sector 7, Dhaka",
          startsAt: oppOpen1Start,
          endsAt: addHours(oppOpen1Start, 5),
          capacity: 30,
          isTimeBased: true,
          status: "OPEN",
          skills: [sTeam, sLead],
        }),
      );

      const oppOpen2Start = daysOffset(9, 10);
      const oppOpen2 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgAlorPathshala.id,
          causeId: cEdu.id,
          title: "Weekend HSC Coding & Digital Skills Workshop",
          description:
            "Guide first-generation college applicants through spreadsheet literacy, safe online research, and introductory programming.",
          location: "Banani, Dhaka",
          startsAt: oppOpen2Start,
          endsAt: addHours(oppOpen2Start, 4),
          capacity: 18,
          isTimeBased: true,
          status: "OPEN",
          skills: [sTeach, sMentor, sCoord],
        }),
      );

      const oppOpen3Start = daysOffset(14, 9);
      const oppOpen3 = await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgAlorPathshala.id,
          causeId: cHealth.id,
          title: "Winter Campus Blood Donation Drive Support",
          description:
            "Non-time-based contribution: assist with donor registration, hydration desk management, and safe post-donation care.",
          location: "Kuratoli, Dhaka",
          startsAt: oppOpen3Start,
          endsAt: addHours(oppOpen3Start, 6),
          capacity: 15,
          isTimeBased: false,
          status: "OPEN",
          skills: [sAid, sEvent],
        }),
      );

      const oppOpen4Start = daysOffset(18, 8);
      await m.save(
        m.create(OpportunityEntity, {
          organizationId: orgGreenEarth.id,
          causeId: cDisaster.id,
          title: "Emergency Relief Kit Packing & Inventory",
          description:
            "Pack dry food, oral saline, and water purification kits for monsoon preparedness in northern riverine districts.",
          location: "Tejgaon Hub, Dhaka",
          startsAt: oppOpen4Start,
          endsAt: addHours(oppOpen4Start, 5),
          capacity: 40,
          isTimeBased: true,
          status: "OPEN",
          skills: [sCoord, sEvent, sTeam],
        }),
      );

      // 5. Community Requests
      const reqPastStart = daysOffset(-32, 10);
      const reqPast = await m.save(
        m.create(CommunityRequestEntity, {
          requesterId: emran.id,
          causeId: cEdu.id,
          title: "Emergency SSC Geometry Tutoring (Mirpur 10)",
          description:
            "Need a volunteer tutor for 3 hours of geometry and theorem revision before mock exams.",
          approximateArea: "Mirpur 10, Dhaka",
          startsAt: reqPastStart,
          endsAt: addHours(reqPastStart, 4),
          isTimeBased: true,
          status: "CLOSED",
        }),
      );

      const reqRecentStart = daysOffset(-3, 9);
      const reqRecent = await m.save(
        m.create(CommunityRequestEntity, {
          requesterId: intisar.id,
          causeId: cCare.id,
          title: "Senior Citizen Pharmacy Pickup & Grocery Assist",
          description:
            "Looking for a nearby volunteer to help deliver monthly prescriptions and groceries to an elderly neighbor.",
          approximateArea: "Bashundhara R/A, Block C",
          startsAt: reqRecentStart,
          endsAt: addHours(reqRecentStart, 3),
          isTimeBased: true,
          status: "OPEN",
        }),
      );

      const reqOpen1Start = daysOffset(4, 15);
      await m.save(
        m.create(CommunityRequestEntity, {
          requesterId: nadia.id,
          causeId: cDigital.id,
          title: "Basic Smartphone & Banking Safety Session for Seniors",
          description:
            "Need 2 patient volunteers to walk neighborhood elders through avoiding phishing calls and using mobile health apps.",
          approximateArea: "Mohammadpur, Dhaka",
          startsAt: reqOpen1Start,
          endsAt: addHours(reqOpen1Start, 3),
          isTimeBased: true,
          status: "OPEN",
        }),
      );

      const reqOpen2Start = daysOffset(8, 10);
      await m.save(
        m.create(CommunityRequestEntity, {
          requesterId: emran.id,
          causeId: cHealth.id,
          title: "Urgent B+ Blood Donor Coordination Support",
          description:
            "Non-time-based peer assistance to help verify donor availability and coordinate arrival times with family.",
          approximateArea: "Green Road, Dhaka",
          startsAt: reqOpen2Start,
          endsAt: addHours(reqOpen2Start, 4),
          isTimeBased: false,
          status: "OPEN",
        }),
      );

      // 6. Applications, Participations, Verifications & Impact Records
      // 6A. Intisar -> oppPast1 (ORG VERIFIED, PUBLIC, 6.00 hrs)
      const app1 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: oppPast1.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-52),
        }),
      );
      const part1 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: app1.id,
          volunteerId: intisar.id,
          status: "VERIFIED",
          acceptedAt: daysOffset(-50),
          completionNote:
            "Collected 18 bags of riverside plastic waste and led Zone B sorting table.",
          proposedHours: "6.00",
          completedAt: addHours(oppPast1Start, 6),
        }),
      );
      const ver1 = await m.save(
        m.create(VerificationEntity, {
          participationId: part1.id,
          verifierId: orgOwner.id,
          type: "ORGANIZATION",
          status: "APPROVED",
          confirmedHours: "6.00",
          reason: null,
          decidedAt: daysOffset(-47),
        }),
      );
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: intisar.id,
          verificationId: ver1.id,
          causeId: cEnv.id,
          sourceType: "ORGANIZATION_VERIFIED",
          title: oppPast1.title,
          activityDate: oppPast1Start.toISOString().slice(0, 10),
          status: "ACTIVE",
          visibility: "PUBLIC",
          selfReportedHours: null,
        }),
      );

      // 6B. Intisar -> oppPast2 (ORG VERIFIED, PRIVATE, 4.50 hrs)
      const app2 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: oppPast2.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-28),
        }),
      );
      const part2 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: app2.id,
          volunteerId: intisar.id,
          status: "VERIFIED",
          acceptedAt: daysOffset(-26),
          completionNote:
            "Managed sorting booth near Building D and trained 14 new freshmen.",
          proposedHours: "4.50",
          completedAt: addHours(oppPast2Start, 5),
        }),
      );
      const ver2 = await m.save(
        m.create(VerificationEntity, {
          participationId: part2.id,
          verifierId: orgOwner.id,
          type: "ORGANIZATION",
          status: "APPROVED",
          confirmedHours: "4.50",
          reason: null,
          decidedAt: daysOffset(-23),
        }),
      );
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: intisar.id,
          verificationId: ver2.id,
          causeId: cEnv.id,
          sourceType: "ORGANIZATION_VERIFIED",
          title: oppPast2.title,
          activityDate: oppPast2Start.toISOString().slice(0, 10),
          status: "ACTIVE",
          visibility: "PRIVATE",
          selfReportedHours: null,
        }),
      );

      // 6C. Intisar -> oppPast3 (ORG VERIFIED, PUBLIC, 4.00 hrs)
      const app3 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: oppPast3.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-16),
        }),
      );
      const part3 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: app3.id,
          volunteerId: intisar.id,
          status: "VERIFIED",
          acceptedAt: daysOffset(-15),
          completionNote:
            "Taught vectors, trigonometry, and projectile motion to 12 SSC students.",
          proposedHours: "4.00",
          completedAt: addHours(oppPast3Start, 4),
        }),
      );
      const ver3 = await m.save(
        m.create(VerificationEntity, {
          participationId: part3.id,
          verifierId: orgOwner.id,
          type: "ORGANIZATION",
          status: "APPROVED",
          confirmedHours: "4.00",
          reason: null,
          decidedAt: daysOffset(-11),
        }),
      );
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: intisar.id,
          verificationId: ver3.id,
          causeId: cEdu.id,
          sourceType: "ORGANIZATION_VERIFIED",
          title: oppPast3.title,
          activityDate: oppPast3Start.toISOString().slice(0, 10),
          status: "ACTIVE",
          visibility: "PUBLIC",
          selfReportedHours: null,
        }),
      );

      // 6D. Intisar -> reqPast (COMMUNITY VERIFIED, PUBLIC, 3.00 hrs)
      const app4 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: null,
          requestId: reqPast.id,
          status: "ACCEPTED",
          appliedAt: daysOffset(-35),
        }),
      );
      const part4 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: app4.id,
          volunteerId: intisar.id,
          status: "VERIFIED",
          acceptedAt: daysOffset(-34),
          completionNote:
            "Completed full 3-hour geometry theorem revision with mock question practice.",
          proposedHours: "3.00",
          completedAt: addHours(reqPastStart, 3.5),
        }),
      );
      const ver4 = await m.save(
        m.create(VerificationEntity, {
          participationId: part4.id,
          verifierId: emran.id,
          type: "COMMUNITY",
          status: "APPROVED",
          confirmedHours: "3.00",
          reason: null,
          decidedAt: daysOffset(-31),
        }),
      );
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: intisar.id,
          verificationId: ver4.id,
          causeId: cEdu.id,
          sourceType: "COMMUNITY_VERIFIED",
          title: reqPast.title,
          activityDate: reqPastStart.toISOString().slice(0, 10),
          status: "ACTIVE",
          visibility: "PUBLIC",
          selfReportedHours: null,
        }),
      );

      // 6E. Intisar Self-Reported Record (Unverified, PRIVATE)
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: intisar.id,
          verificationId: null,
          causeId: cCare.id,
          sourceType: "SELF_REPORTED",
          title: "Campus Winter Clothing Collection Drive",
          activityDate: daysOffset(-60).toISOString().slice(0, 10),
          status: "ACTIVE",
          visibility: "PRIVATE",
          selfReportedHours: "5.00",
        }),
      );

      // 6F. Emran -> oppPast1 (REVOKED example + Fraud Flag demo!)
      const appRev = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: emran.id,
          opportunityId: oppPast1.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-51),
        }),
      );
      const partRev = await m.save(
        m.create(ParticipationEntity, {
          applicationId: appRev.id,
          volunteerId: emran.id,
          status: "REVOKED",
          acceptedAt: daysOffset(-50),
          completionNote: "Duplicate attendance entry submitted after shift.",
          proposedHours: "5.00",
          completedAt: addHours(oppPast1Start, 5),
        }),
      );
      const verRev = await m.save(
        m.create(VerificationEntity, {
          participationId: partRev.id,
          verifierId: orgOwner.id,
          type: "ORGANIZATION",
          status: "REVOKED",
          confirmedHours: "5.00",
          reason: "Duplicate verification record withdrawn by administrator.",
          decidedAt: daysOffset(-46),
        }),
      );
      await m.save(
        m.create(ImpactRecordEntity, {
          volunteerId: emran.id,
          verificationId: verRev.id,
          causeId: cEnv.id,
          sourceType: "ORGANIZATION_VERIFIED",
          title: oppPast1.title,
          activityDate: oppPast1Start.toISOString().slice(0, 10),
          status: "REVOKED",
          visibility: "PUBLIC",
          selfReportedHours: null,
        }),
      );

      // 6G. LIVE VERIFICATION QUEUE ITEMS (Ready to click Approve/Reject in defense!)
      // Item 1: Emran -> oppRecent (PENDING_VERIFICATION awaiting Org Owner Umme!)
      const appPend1 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: emran.id,
          opportunityId: oppRecent.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-5),
        }),
      );
      const partPend1 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: appPend1.id,
          volunteerId: emran.id,
          status: "PENDING_VERIFICATION",
          acceptedAt: daysOffset(-4),
          completionNote:
            "Cleared plastics along the west walkway and logged 12 sorting sacks with the ward lead.",
          proposedHours: "4.50",
          completedAt: addHours(oppRecentStart, 5.5),
        }),
      );

      // Item 2: Nadia -> oppRecent (PENDING_VERIFICATION awaiting Org Owner Umme!)
      const appPend2 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: nadia.id,
          opportunityId: oppRecent.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-5),
        }),
      );
      const partPend2 = await m.save(
        m.create(ParticipationEntity, {
          applicationId: appPend2.id,
          volunteerId: nadia.id,
          status: "PENDING_VERIFICATION",
          acceptedAt: daysOffset(-4),
          completionNote:
            "Coordinated hydration desk and volunteer safety sign-in sheet for 3.5 hours.",
          proposedHours: "3.50",
          completedAt: addHours(oppRecentStart, 4.5),
        }),
      );

      // Item 3: Nadia -> reqRecent (PENDING_VERIFICATION awaiting Community Requester Intisar!)
      const appPend3 = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: nadia.id,
          opportunityId: null,
          requestId: reqRecent.id,
          status: "ACCEPTED",
          appliedAt: daysOffset(-5),
        }),
      );
      await m.save(
        m.create(ParticipationEntity, {
          applicationId: appPend3.id,
          volunteerId: nadia.id,
          status: "PENDING_VERIFICATION",
          acceptedAt: daysOffset(-4),
          completionNote:
            "Picked up prescriptions from Lazz Pharma and delivered weekly groceries safely.",
          proposedHours: "2.00",
          completedAt: addHours(reqRecentStart, 2.5),
        }),
      );

      // 6H. Intisar ACCEPTED participation on oppRecent (ready to Submit Completion live!)
      const appAcc = await m.save(
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: oppRecent.id,
          requestId: null,
          status: "ACCEPTED",
          appliedAt: daysOffset(-5),
        }),
      );
      await m.save(
        m.create(ParticipationEntity, {
          applicationId: appAcc.id,
          volunteerId: intisar.id,
          status: "ACCEPTED",
          acceptedAt: daysOffset(-4),
          completionNote: null,
          proposedHours: null,
          completedAt: null,
        }),
      );

      // 6I. Pending applications for Incoming Application Review tab!
      await m.save(ApplicationEntity, [
        m.create(ApplicationEntity, {
          volunteerId: intisar.id,
          opportunityId: oppOpen1.id,
          requestId: null,
          status: "PENDING",
          appliedAt: daysOffset(-1),
        }),
        m.create(ApplicationEntity, {
          volunteerId: nadia.id,
          opportunityId: oppOpen2.id,
          requestId: null,
          status: "PENDING",
          appliedAt: daysOffset(-1),
        }),
        m.create(ApplicationEntity, {
          volunteerId: emran.id,
          opportunityId: oppOpen3.id,
          requestId: null,
          status: "PENDING",
          appliedAt: daysOffset(-1),
        }),
      ]);

      // 7. Fraud Flags (2 OPEN flags for Admin Governance Queue)
      await m.save(FraudFlagEntity, [
        m.create(FraudFlagEntity, {
          participationId: partPend1.id,
          ruleCode: "OVERLAPPING_TIME",
          details: {
            note: "Concurrent volunteer schedule window detected during submission review",
            proposedHours: 4.5,
          },
          status: "OPEN",
        }),
        m.create(FraudFlagEntity, {
          participationId: partPend2.id,
          ruleCode: "RAPID_COMPLETION",
          details: {
            note: "Completion logged rapidly after shift window opened — requires organizer confirmation",
            minutesSinceAcceptance: 3.2,
          },
          status: "OPEN",
        }),
      ]);

      // 8. Immutable Audit Logs
      await m.save(AuditLogEntity, [
        m.create(AuditLogEntity, {
          actorId: admin.id,
          action: "ORGANIZATION_APPROVED",
          targetType: "organization",
          targetId: orgGreenEarth.id,
          reason: "Verified NGO registration documents and campus chapter contact.",
          details: { organizationName: orgGreenEarth.name },
          createdAt: daysOffset(-90),
        }),
        m.create(AuditLogEntity, {
          actorId: admin.id,
          action: "ORGANIZATION_APPROVED",
          targetType: "organization",
          targetId: orgAlorPathshala.id,
          reason: "Verified community tutoring initiative.",
          details: { organizationName: orgAlorPathshala.name },
          createdAt: daysOffset(-75),
        }),
        m.create(AuditLogEntity, {
          actorId: orgOwner.id,
          action: "VERIFICATION_APPROVED",
          targetType: "verification",
          targetId: ver1.id,
          reason: null,
          details: { confirmedHours: "6.00" },
          createdAt: daysOffset(-47),
        }),
        m.create(AuditLogEntity, {
          actorId: admin.id,
          action: "VERIFICATION_REVOKED",
          targetType: "verification",
          targetId: verRev.id,
          reason: "Duplicate verification record withdrawn after attendance audit.",
          details: { previousHours: "5.00" },
          createdAt: daysOffset(-46),
        }),
        m.create(AuditLogEntity, {
          actorId: emran.id,
          action: "VERIFICATION_APPROVED",
          targetType: "verification",
          targetId: ver4.id,
          reason: null,
          details: { confirmedHours: "3.00", type: "COMMUNITY" },
          createdAt: daysOffset(-31),
        }),
        m.create(AuditLogEntity, {
          actorId: orgOwner.id,
          action: "VERIFICATION_APPROVED",
          targetType: "verification",
          targetId: ver3.id,
          reason: null,
          details: { confirmedHours: "4.00" },
          createdAt: daysOffset(-11),
        }),
      ]);

      console.log("[Seeder] Successfully seeded ImpactID demo dataset!");
      console.log("  Admin:      admin@impactid.org       / Admin@1234");
      console.log("  Org Owner:  org@greenearth.org       / Org@1234");
      console.log("  Volunteer:  intisar@impactid.org     / Volunteer@1234");
      console.log("  Volunteer:  emran@impactid.org       / Volunteer@1234");
      console.log("  Volunteer:  nadia@impactid.org       / Volunteer@1234");
      console.log(`  Public Share Token: ${DEMO_SHARE_TOKEN}`);
    });
  } finally {
    await ds.destroy();
  }
}

seed().catch((err) => {
  console.error("[Seeder] Failed:", err);
  process.exit(1);
});
