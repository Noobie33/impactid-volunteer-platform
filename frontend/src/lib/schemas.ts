import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(3, "Display name must be at least 3 characters")
    .max(150, "Display name cannot exceed 150 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["VOLUNTEER", "ORGANIZATION"]),
});

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(3, "Display name must be at least 3 characters")
    .max(150, "Display name cannot exceed 150 characters"),
  bio: z.string().max(500, "Bio cannot exceed 500 characters").optional(),
});

export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Organization name must be at least 3 characters")
    .max(200, "Name cannot exceed 200 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
});

export const opportunitySchema = z
  .object({
    organizationId: z.string().uuid("Select an approved organization"),
    causeId: z.string().uuid("Select a cause"),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title cannot exceed 200 characters"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters"),
    location: z.string().max(200, "Location cannot exceed 200 characters").optional(),
    startsAt: z.string().min(1, "Start date and time is required"),
    endsAt: z.string().min(1, "End date and time is required"),
    capacity: z.coerce
      .number()
      .int("Capacity must be a whole number")
      .min(1, "Capacity must be at least 1"),
    isTimeBased: z.boolean().default(true),
    skillIds: z.array(z.string().uuid()).optional(),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: "End time must be after start time",
    path: ["endsAt"],
  });

export const communityRequestSchema = z
  .object({
    causeId: z.string().uuid("Select a cause"),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(200, "Title cannot exceed 200 characters"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters"),
    approximateArea: z
      .string()
      .trim()
      .min(3, "Approximate area is required (e.g., Mirpur 10, Dhaka)")
      .max(200, "Area cannot exceed 200 characters"),
    startsAt: z.string().min(1, "Start date and time is required"),
    endsAt: z.string().min(1, "End date and time is required"),
    isTimeBased: z.boolean().default(true),
  })
  .refine((data) => new Date(data.endsAt) > new Date(data.startsAt), {
    message: "End time must be after start time",
    path: ["endsAt"],
  });

export const completionSchema = z.object({
  completionNote: z
    .string()
    .trim()
    .min(5, "Completion note must be at least 5 characters")
    .max(1000, "Completion note cannot exceed 1000 characters"),
  proposedHours: z.coerce.number().min(0.25, "Minimum 0.25 hours").optional(),
});

export const approveVerificationSchema = z.object({
  confirmedHours: z.coerce
    .number()
    .min(0, "Hours cannot be negative")
    .max(999999.99, "Hours value too large")
    .optional(),
});

export const reasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a clear reason (at least 3 characters)")
    .max(2000, "Reason cannot exceed 2000 characters"),
});

export const selfReportedSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Activity title must be at least 3 characters")
    .max(200, "Title cannot exceed 200 characters"),
  activityDate: z.string().min(1, "Activity date is required"),
  causeId: z.string().uuid().optional().or(z.literal("")),
  selfReportedHours: z.coerce.number().min(0.25, "Minimum 0.25 hours").optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).default("PRIVATE"),
});

export const catalogSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
});
