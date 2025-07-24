import { z } from 'zod';

export const RequestForLeaveSchema = z
  .object({
    employeeId: z
      .string({ message: 'Employee id must be string' })
      .uuid('Employee id must be uuid'),
    startDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
    endDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start < end;
    },
    {
      message: 'Start date must be before end date',
      path: ['startDate'],
    }
  );

export type RequestForLeaveRequest = z.infer<typeof RequestForLeaveSchema>;

export const AddLeaveSchema = z
  .object({
    employeeId: z
      .string({ message: 'Employee id must be string' })
      .uuid('Employee id must be uuid'),
    startDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
    endDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'End date it too short')
      .max(10, 'End date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid end date format, expected: YYYY-MM-DD'
      ),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start < end;
    },
    {
      message: 'Start date must be before end date',
      path: ['startDate'],
    }
  );

export type AddLeaveRequest = z.infer<typeof AddLeaveSchema>;

export const GetLeavesForEmployeeSchema = z.object({
  employeeId: z
    .string({ message: 'Employee id must be string' })
    .uuid('Employee id must be UUID'),
  startDate: z
    .string({ message: 'Date must be string' })
    .min(10, 'Start date it too short')
    .max(10, 'Start Date is too long')
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      'Invalid start date format, expected: YYYY-MM-DD'
    ),
  endDate: z
    .string({ message: 'Date must be string' })
    .min(10, 'Start date it too short')
    .max(10, 'Start Date is too long')
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      'Invalid start date format, expected: YYYY-MM-DD'
    ),
});

export type GetLeavesForEmployeeRequest = z.infer<typeof GetLeavesForEmployeeSchema>;

export const GetAllLeavesSchema = z.object({
  onlyApproved: z
    .boolean({ message: 'Approved must be from value: TRUE or FALSE.' })
    .optional(),
});

export type GetAllLeavesRequest = z.infer<typeof GetAllLeavesSchema>;

export const RemoveLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type RemoveLeaveRequest = z.infer<typeof RemoveLeaveSchema>;

export const UpdateLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
  isApproved: z.boolean({ message: 'Approved statust must be TRUE or FALSE' }),
});

export type UpdateLeaveRequest = z.infer<typeof UpdateLeaveSchema>;

export const GetRemainingLeaveForEmployeeSchema = z.object({
  employeeId: z
    .string({ message: 'Employee id must be string' })
    .uuid('Employee id must be UUID'),
});

export type GetRemainingLeaveForEmployeeRequest = z.infer<
  typeof GetRemainingLeaveForEmployeeSchema
>;
