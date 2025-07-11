import { z } from "zod";

export const AddLeaveSchema = z.object({
  employeeId: z
    .string({ message: "Employee id must be string" })
    .uuid("Employee id must be uuid"),
  date: z
    .string({ message: "Date must be string" })
    .min(10, "Start date it too short")
    .max(10, "Start Date is too long")
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      "Invalid start date format, expected: YYYY-MM-DD"
    ),
  hours: z
    .number({ message: "Hours of leave must be number" })
    .min(1, "Minimum hours is 1")
    .max(24, "Maximum hours is 24"),
});

export type AddLeaveRequest = z.infer<typeof AddLeaveSchema>;

export const GetLeavesForEmployeeSchema = z.object({
  employeeId: z
    .string({ message: "Employee id must be string" })
    .uuid("Employee id must be UUID"),
  startDate: z
    .string({ message: "Date must be string" })
    .min(10, "Start date it too short")
    .max(10, "Start Date is too long")
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      "Invalid start date format, expected: YYYY-MM-DD"
    ),
  endDate: z
    .string({ message: "Date must be string" })
    .min(10, "Start date it too short")
    .max(10, "Start Date is too long")
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      "Invalid start date format, expected: YYYY-MM-DD"
    ),
});

export type GetLeavesForEmployeeRequest = z.infer<
  typeof GetLeavesForEmployeeSchema
>;

export const RemoveLeaveSchema = z.object({
  leaveId: z
    .string({ message: "Leave id must be string" })
    .uuid("Leave id must be UUID"),
});

export type RemoveLeaveRequest = z.infer<typeof RemoveLeaveSchema>;

export const UpdateLeaveSchema = z.object({
  leaveId: z
    .string({ message: "Leave id must be string" })
    .uuid("Leave id must be UUID"),
  hours: z
    .number({ message: "Hours must be number" })
    .min(1, "Minimum hours is 1")
    .max(24, "Maximum hours is 24"),
});

export type UpdateLeaveRequest = z.infer<typeof UpdateLeaveSchema>;

export const GetRemainingLeaveForEmployeeSchema = z.object({
  employeeId: z
    .string({ message: "Employee id must be string" })
    .uuid("Employee id must be UUID"),
});

export type GetRemainingLeaveForEmployeeRequest = z.infer<
  typeof GetRemainingLeaveForEmployeeSchema
>;
