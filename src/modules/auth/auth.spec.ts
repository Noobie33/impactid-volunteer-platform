import { ForbiddenException, UnauthorizedException } from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";

import { validate } from "class-validator";

import * as bcrypt from "bcrypt";

import { Role } from "@/common/enums/role.enum";

import { UserService } from "../user/user.service";

import { AuthService } from "./auth.service";

import { AuthDto, RefreshTokenDto, RegisterDto } from "./dto/auth.dto";
 
describe("AuthService & Auth DTO Validation", () => {

  let service: AuthService;

  let validPasswordHash: string;
 
  let userService: {

    createUserWithProfile: jest.Mock;

    findOneByEmail: jest.Mock;

    findOneById: jest.Mock;

  };

  let jwtService: {

    signAsync: jest.Mock;

    verifyAsync: jest.Mock;

  };
 
  beforeAll(async () => {

    validPasswordHash = await bcrypt.hash("Password@123", 4);

  });
 
  beforeEach(() => {

    userService = {

      createUserWithProfile: jest.fn(),

      findOneByEmail: jest.fn(),

      findOneById: jest.fn(),

    };
 
    jwtService = {

      signAsync: jest

        .fn()

        .mockResolvedValueOnce("mock-access-token")

        .mockResolvedValueOnce("mock-refresh-token"),

      verifyAsync: jest.fn(),

    };
 
    service = new AuthService(

      userService as unknown as UserService,

      jwtService as unknown as JwtService,

    );

  });
 
  describe("DTO Validation", () => {

    it("accepts a valid VOLUNTEER registration payload on RegisterDto", async () => {

      const dto = new RegisterDto();

      dto.displayName = "Umme Fahmida";

      dto.email = "umme@example.com";

      dto.password = "Password@123";

      dto.role = Role.VOLUNTEER;
 
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);

    });
 
    it("rejects ADMINISTRATOR self-registration on RegisterDto", async () => {

      const dto = new RegisterDto();

      dto.displayName = "Admin Attempt";

      dto.email = "admin-try@example.com";

      dto.password = "Password@123";

      dto.role = Role.ADMINISTRATOR;
 
      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);

      expect(errors[0].property).toBe("role");

      expect(errors[0].constraints?.isIn).toContain(

        "VOLUNTEER or ORGANIZATION",

      );

    });
 
    it("rejects short displayName, invalid email, and short password on RegisterDto", async () => {

      const dto = new RegisterDto();

      dto.displayName = "Al";

      dto.email = "not-an-email";

      dto.password = "short";
 
      const errors = await validate(dto);

      const props = errors.map((e) => e.property);

      expect(props).toEqual(

        expect.arrayContaining(["displayName", "email", "password"]),

      );

    });
 
    it("validates AuthDto email and non-empty password", async () => {

      const validDto = new AuthDto();

      validDto.email = "umme@example.com";

      validDto.password = "Password@123";

      expect(await validate(validDto)).toHaveLength(0);
 
      const invalidDto = new AuthDto();

      invalidDto.email = "invalid-email";

      invalidDto.password = "";

      const errors = await validate(invalidDto);

      expect(errors.map((e) => e.property)).toEqual(

        expect.arrayContaining(["email", "password"]),

      );

    });
 
    it("rejects an empty refresh_token on RefreshTokenDto", async () => {

      const dto = new RefreshTokenDto();

      dto.refresh_token = "";
 
      const errors = await validate(dto);

      expect(errors.length).toBeGreaterThan(0);

      expect(errors[0].property).toBe("refresh_token");

    });

  });
 
  describe("register()", () => {

    it("hashes the password, creates user with profile, and returns safe user plus tokens", async () => {

      userService.createUserWithProfile.mockResolvedValue({

        id: "user-1",

        email: "umme@example.com",

        passwordHash: "hashed-secret",

        role: Role.VOLUNTEER,

        status: "ACTIVE",

        profile: {

          displayName: "Umme Fahmida",

          bio: null,

          sharingEnabled: false,

          shareToken: "token-123",

        },

      });
 
      const result = await service.register({

        displayName: "Umme Fahmida",

        email: "umme@example.com",

        password: "Password@123",

        role: Role.VOLUNTEER,

      });
 
      expect(userService.createUserWithProfile).toHaveBeenCalledTimes(1);

      const createArg = userService.createUserWithProfile.mock.calls[0][0];

      expect(createArg.passwordHash).not.toBe("Password@123");

      expect(

        await bcrypt.compare("Password@123", createArg.passwordHash),

      ).toBe(true);
 
      expect(result.access_token).toBe("mock-access-token");

      expect(result.refresh_token).toBe("mock-refresh-token");

      expect(result.user.displayName).toBe("Umme Fahmida");

      expect(result.user).not.toHaveProperty("passwordHash");

    });

  });
 
  describe("signIn()", () => {

    it("throws UnauthorizedException when no user exists for the email", async () => {

      userService.findOneByEmail.mockResolvedValue(null);
 
      await expect(

        service.signIn({

          email: "missing@example.com",

          password: "Password@123",

        }),

      ).rejects.toThrow(UnauthorizedException);

    });
 
    it("throws ForbiddenException when the user account is SUSPENDED", async () => {

      userService.findOneByEmail.mockResolvedValue({

        id: "user-2",

        email: "suspended@example.com",

        passwordHash: validPasswordHash,

        role: Role.VOLUNTEER,

        status: "SUSPENDED",

      });
 
      await expect(

        service.signIn({

          email: "suspended@example.com",

          password: "Password@123",

        }),

      ).rejects.toThrow(ForbiddenException);

    });
 
    it("throws UnauthorizedException when the password does not match", async () => {

      userService.findOneByEmail.mockResolvedValue({

        id: "user-3",

        email: "umme@example.com",

        passwordHash: validPasswordHash,

        role: Role.VOLUNTEER,

        status: "ACTIVE",

      });
 
      await expect(

        service.signIn({

          email: "umme@example.com",

          password: "WrongPassword@999",

        }),

      ).rejects.toThrow(UnauthorizedException);

    });
 
    it("returns tokens and safe user info with email prefix fallback when profile is absent", async () => {

      userService.findOneByEmail.mockResolvedValue({

        id: "user-3",

        email: "umme@example.com",

        passwordHash: validPasswordHash,

        role: Role.ORGANIZATION,

        status: "ACTIVE",

        profile: null,

      });
 
      const result = await service.signIn({

        email: "umme@example.com",

        password: "Password@123",

      });
 
      expect(result.access_token).toBe("mock-access-token");

      expect(result.refresh_token).toBe("mock-refresh-token");

      expect(result.user.displayName).toBe("umme");

      expect(result.user.sharingEnabled).toBe(false);

    });

  });
 
  describe("refresh()", () => {

    it("throws UnauthorizedException when the refresh token fails verification", async () => {

      jwtService.verifyAsync.mockRejectedValue(new Error("jwt expired"));
 
      await expect(service.refresh("expired-token")).rejects.toThrow(

        UnauthorizedException,

      );

    });
 
    it("throws UnauthorizedException when token payload has no user_id", async () => {

      jwtService.verifyAsync.mockResolvedValue({});
 
      await expect(service.refresh("malformed-token")).rejects.toThrow(

        UnauthorizedException,

      );

    });
 
    it("throws ForbiddenException when the user is suspended", async () => {

      jwtService.verifyAsync.mockResolvedValue({ user_id: "user-2" });

      userService.findOneById.mockResolvedValue({

        id: "user-2",

        email: "suspended@example.com",

        role: Role.VOLUNTEER,

        status: "SUSPENDED",

      });
 
      await expect(service.refresh("valid-token")).rejects.toThrow(

        ForbiddenException,

      );

    });
 
    it("issues new tokens for a valid refresh token and active user", async () => {

      jwtService.verifyAsync.mockResolvedValue({ user_id: "user-1" });

      userService.findOneById.mockResolvedValue({

        id: "user-1",

        email: "umme@example.com",

        role: Role.VOLUNTEER,

        status: "ACTIVE",

        profile: {

          displayName: "Umme Fahmida",

          bio: "Volunteer",

          sharingEnabled: true,

          shareToken: "share-abc",

        },

      });
 
      const result = await service.refresh("valid-refresh-token");
 
      expect(result.access_token).toBe("mock-access-token");

      expect(result.refresh_token).toBe("mock-refresh-token");

      expect(result.user.id).toBe("user-1");

      expect(result.user.sharingEnabled).toBe(true);

    });

  });

});
 