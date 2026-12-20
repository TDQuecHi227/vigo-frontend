export type SystemRole = 'USER' | 'ADMIN' | string;

export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  authProvider: 'LOCAL' | 'GOOGLE' | string;
  status: string;
  systemRole: SystemRole;
  avatarUrl?: string;
  role?: string;
}

export function isSystemAdmin(user?: Pick<AuthUser, 'systemRole'> | null): boolean {
  return user?.systemRole === 'ADMIN';
}

export interface UserProfile extends AuthUser {
  emailVerifiedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface SessionInfo {
  id: string;
  deviceName?: string | null;
  createdAt: string;
  lastUsedAt?: string | null;
  current: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  sessionId: string;
  user: AuthUser;
}

export interface LoginRequest { email: string; password: string }
export interface RegisterRequest extends LoginRequest { displayName: string }
export interface VerifyEmailRequest { email: string; code: string }

