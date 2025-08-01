import { z } from 'zod';
import { LeaveTypes } from '../../constants/leaveTypes';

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
    newType: z.string({ message: 'New type must be string' }),
    reason: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.newType === LeaveTypes.BEREAVEMENT && !data.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Powód jest wymagany, gdy typ urlopu to Urlop okolicznościowy',
        path: ['reason'],
      });
    }
  });

export type RequestForLeaveRequest = z.infer<typeof RequestForLeaveSchema>;

export const AddLeaveSchema = z.object({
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
  newType: z.string({ message: 'New type must be string' }),
});

export type AddLeaveRequest = z.infer<typeof AddLeaveSchema>;

export const GetLeaveByIdSchema = z.object({
  leaveId: z
    .string({ message: 'Leave ID is required' })
    .uuid('Leave ID must be UUID'),
});

export type GetLeaveByIdRequest = z.infer<typeof GetLeaveByIdSchema>;

export const DisapproveLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type DisapproveLeaveRequest = z.infer<typeof DisapproveLeaveSchema>;

export const ApproveLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type ApproveLeaveRequest = z.infer<typeof ApproveLeaveSchema>;

export const UpdateLeaveAdminSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
  newStatus: z.string({ message: 'New status must be string' }),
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
  newType: z.string({ message: 'New type must be string' }),
});

export type UpdateLeaveAdminRequest = z.infer<typeof UpdateLeaveAdminSchema>;

export const GenerateMonthlyReportOptimaSchema = z.object({
  year: z
    .string()
    .regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
  month: z
    .string()
    .regex(
      new RegExp(/^(?:0[1-9]|1[0-2])/),
      'Invalid month format, must have two digits'
    ),
});

export type GenerateMonthlyReportOptimaRequest = z.infer<
  typeof GenerateMonthlyReportOptimaSchema
>;
