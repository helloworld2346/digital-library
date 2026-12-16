import { create } from 'zustand';
import { apiClient } from '../api/client';
import type { AuthLoginResponse, User } from '../types/api';

const TOKEN_KEY = 'dl_auth_token';
const DEMO_USER_KEY = 'dl_demo_admin_user';

const DEMO_ADMIN_USER: User = {
  id: 'demo-admin',
  username: 'admin',
  full_name: 'Quản trị viên (Chế độ Offline)',
  role: 'admin',
};

interface AuthState {
  user: User | null;
  token: string | null;
  isDemoMode: boolean;
  isHydrated: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string; networkError?: boolean }>;
  loginDemo: () => void;
  logout: () => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null,
  isDemoMode: false,
  isHydrated: false,

  login: async (username, password) => {
    try {
      const res = await apiClient.post<AuthLoginResponse>('/auth/login', {
        username: username.trim(),
        password,
      });
      localStorage.setItem(TOKEN_KEY, res.data.token);
      localStorage.removeItem(DEMO_USER_KEY);
      set({
        token: res.data.token,
        user: res.data.user,
        isDemoMode: false,
        isHydrated: true,
      });
      return { ok: true };
    } catch (err: unknown) {
      const axErr = err as { response?: { status?: number; data?: { error?: string } } };
      if (!axErr.response) {
        return {
          ok: false,
          networkError: true,
          error: 'Không kết nối được máy chủ Backend (Go API). Bạn có thể bật chế độ Offline Demo để trải nghiệm giao diện quản trị.',
        };
      }
      if (axErr.response.status === 401) {
        return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
      }
      return {
        ok: false,
        error: axErr.response.data?.error || 'Đăng nhập thất bại. Vui lòng thử lại.',
      };
    }
  },

  loginDemo: () => {
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(DEMO_ADMIN_USER));
    localStorage.removeItem(TOKEN_KEY);
    set({
      token: null,
      user: DEMO_ADMIN_USER,
      isDemoMode: true,
      isHydrated: true,
    });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(DEMO_USER_KEY);
    set({
      token: null,
      user: null,
      isDemoMode: false,
    });
  },

  hydrate: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        const res = await apiClient.get<{ user: User }>('/auth/me');
        set({
          token,
          user: res.data.user,
          isDemoMode: false,
          isHydrated: true,
        });
        return;
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      }
    }

    const demoRaw = localStorage.getItem(DEMO_USER_KEY);
    if (demoRaw) {
      try {
        const demoUser = JSON.parse(demoRaw) as User;
        set({
          token: null,
          user: demoUser,
          isDemoMode: true,
          isHydrated: true,
        });
        return;
      } catch {
        localStorage.removeItem(DEMO_USER_KEY);
      }
    }

    set({ token: null, user: null, isDemoMode: false, isHydrated: true });
  },
}));
