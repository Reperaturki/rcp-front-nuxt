import { JsonValue } from "@prisma/client/runtime/library";

export interface AddLeaveResponse {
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

export interface GetLeavesForEmployeeResponse {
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
