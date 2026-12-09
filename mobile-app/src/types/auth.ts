export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "seller" | "admin";
  profileImage?: string;
  isActive?: boolean;
  isVerified?: boolean;
  createdAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token: string;
  user: User;
}

export interface RegisterResponse {
  success: boolean;
  message?: string;
  token?: string;
  user: User;
}

export interface UserResponse {
  success: boolean;
  user: User;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  login: (data: LoginRequest) => Promise<void>;

  register: (
    data: RegisterRequest
  ) => Promise<void>;

  logout: () => Promise<void>;

  initialize: () => Promise<void>;

  clearError: () => void;
}