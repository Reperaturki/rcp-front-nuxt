import type { JsonValue } from "./json";

export interface GetCardReaderByIdResponse {
  id: string;
  name: string;
  type: string;
  readerIp: string | null;
  departments: { id: string; name: string }[];
  metadata?: JsonValue;
  createdAt: Date;
}

export interface CreateCardReaderResponse extends GetCardReaderByIdResponse {
  updatedAt: Date;
  deletedAt: Date | null;
}

export type UpdateCardReaderResponse = CreateCardReaderResponse;

export interface GetAllCardReadersResponse {
  readers: GetCardReaderByIdResponse[];
  count: number;
  offset: number;
  limit: number;
}

export interface DeleteCardReaderResponse {
  message: string;
}

export interface RestartCardReaderResponse {
  message: string;
  readerIp: string;
}
