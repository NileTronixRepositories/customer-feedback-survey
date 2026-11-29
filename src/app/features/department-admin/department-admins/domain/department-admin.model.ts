export interface CreateDepartmentAdminPayload {
  departmentId: string;
  nameEn: string;
  nameAr: string;
  userName: string;
  email: string | null;
  phoneNumber: string;
  password: string;
}

export interface CreateDepartmentAdminResponse {
  applicationUserId: string;
  departmentAdminId: string;
  departmentId: string;
  nameEn: string;
  userName: string;
  email: string | null;
}

export interface DepartmentAdminStateChangeResult {
  departmentAdminId: string;
  applicationUserId: string;
  isActive: boolean;
}

export interface DepartmentAdminStateChangeApiResponse {
  departmentAdminId?: string | number;
  applicationUserId?: string | number;
  isActive?: boolean | null;
}
