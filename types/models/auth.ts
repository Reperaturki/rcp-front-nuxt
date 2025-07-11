export interface LoginUser {
  id: string;
  username: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginResponse {
  user: LoginUser;
}

export interface ChangePasswordResponse {
  message: string;
}

export interface RequestPasswordResetResponse {
  message: string;
  retryAfterSeconds?: number;
}

export interface ResetPasswordResponse {
  message: string;
}
