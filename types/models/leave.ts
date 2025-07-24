import type { JsonValue } from '@prisma/client/runtime/library';

export interface RequestForLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AddLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetLeavesForEmployeeResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetAllLeavesResponse {
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    metadata?: JsonValue;
    employee: {
      id: string;
      firstName: string;
      lastName: string;
    };
    createdAt: Date;
    updatedAt: Date;
    rejectedAt: Date;
  }[];
}

export interface RemoveLeaveResponse {
  message: string;
}

export interface UpdateLeaveResponse {
  id: string;
  date: Date;
  hours: number;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetRemainingLeaveForEmployeeResponse {
  usedHours: number;
  remainingHours: number;
}
