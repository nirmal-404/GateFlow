export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  email: string;
  fullName: string;
}

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
}

export interface JwtPayload {
  sub?: string;
  iss?: string;
  iat?: number;
  exp?: number;
  [key: string]: any;
}
