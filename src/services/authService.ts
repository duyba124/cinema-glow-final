import apiClient from "@/lib/apiClient";

// ─── Matches Users table ───────────────────────────────────────────────────────
export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;    // maps to Users.FullName
  email: string;
  password: string;
  phoneNumber?: string;
}

export interface AuthUser {
  id: number;
  fullName: string;    // Users.FullName
  email: string;
  phoneNumber?: string;
  avatar?: string;
  role: string;        // 'Admin' | 'Staff' | 'User'
  loyaltyPoints?: number;
  cinemaId?: number;   // Which cinema this admin manages
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

/** POST /api/auth/login */
export const apiLogin = async (payload: LoginPayload): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", payload);
  return data;
};

/** POST /api/auth/register */
export const apiRegister = async (payload: RegisterPayload): Promise<AuthResponse> => {
  const { data } = await apiClient.post<AuthResponse>("/auth/register", payload);
  return data;
};

/** POST /api/auth/logout */
export const apiLogout = async (): Promise<void> => {
  try {
    await apiClient.post("/auth/logout");
  } catch {
    // ignore
  }
};

/** GET /api/auth/me — restore session from stored JWT */
export const apiGetMe = async (): Promise<AuthUser> => {
  const { data } = await apiClient.get<AuthUser>("/auth/me");
  return data;
};

/** PUT /api/auth/profile — update profile */
export const apiUpdateProfile = async (payload: Partial<AuthUser>): Promise<AuthUser> => {
  const { data } = await apiClient.put<AuthUser>("/auth/profile", payload);
  return data;
};

/** PUT /api/auth/password — change password */
export const apiChangePassword = async (payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> => {
  await apiClient.put("/auth/password", payload);
};

/** GET /api/auth/users — fetch all users for admin */
export const fetchUsers = async (): Promise<AuthUser[]> => {
  const { data } = await apiClient.get<AuthUser[]>("/auth/users");
  return data;
};

/** POST /api/auth/create-admin */
export const apiCreateAdmin = async (payload: RegisterPayload & { cinemaId?: number }): Promise<void> => {
  await apiClient.post("/auth/create-admin", payload);
};

export const apiDeleteUser = async (id: number): Promise<void> => {
  await apiClient.delete(`/admin/user/${id}`);
};

export const apiPurgeInactiveUsers = async (): Promise<{ count?: number, message: string }> => {
  const { data } = await apiClient.delete(`/admin/inactive-users`);
  return data;
};

/** GET /api/auth/admins */
export const fetchAdmins = async (): Promise<AuthUser[]> => {
  const { data } = await apiClient.get<AuthUser[]>("/auth/admins");
  return data;
};
