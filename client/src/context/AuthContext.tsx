import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import type { User, UserRole } from '../types';

interface StaffProfile {
  id: number;
  employee_code: string;
  specialty: string;
  availability_status: string;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  studentId?: string;
  department?: string;
  phone?: string;
}

interface AuthContextValue {
  user: User | null;
  staffProfile: StaffProfile | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<User>;
  register: (data: RegisterInput) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setStaffProfile(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{
        user: User;
        staffProfile: StaffProfile | null;
      }>('/api/auth/me');
      setUser(data.user);
      setStaffProfile(data.staffProfile);
    } catch {
      setStoredToken(null);
      setUser(null);
      setStaffProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(
    async (email: string, password: string, expectedRole?: UserRole) => {
      const data = await apiRequest<{
        token: string;
        user: User;
        staffProfile?: StaffProfile | null;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, expectedRole }),
      });
      setStoredToken(data.token);
      setUser(data.user);
      setStaffProfile(data.staffProfile ?? null);
      return data.user;
    },
    []
  );

  const register = useCallback(async (input: RegisterInput) => {
    const data = await apiRequest<{ token: string; user: User }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    setStoredToken(data.token);
    setUser(data.user);
    setStaffProfile(null);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setStaffProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        staffProfile,
        loading,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
