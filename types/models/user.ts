export interface GetMeResponse {
  id: string;
  email: string;
  role: string;
  username: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateMeResponse {
  id: string;
  email: string;
  role: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
}
