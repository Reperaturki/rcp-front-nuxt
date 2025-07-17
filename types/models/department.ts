export interface GetAllDepartmentsResponse {
  departments: {
    id: string;
    name: string;
    createdAt: Date;
  }[];
}

export interface CreateDepartmentResponse {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface UpdateDepartmentResponse {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface DeleteDepartmentResponse {
  message: string;
}
