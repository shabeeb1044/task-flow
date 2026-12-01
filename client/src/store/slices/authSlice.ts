import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser, UserRole } from '@/types/domain.types';
import { STORAGE_KEYS } from '@/utils/constants';

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'staff';
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.trim().length > 0 &&
    typeof candidate.name === 'string' &&
    typeof candidate.email === 'string' &&
    isUserRole(candidate.role) &&
    (candidate.createdAt === undefined ||
      typeof candidate.createdAt === 'string')
  );
}

function readStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)?.trim();
    return raw ? raw : null;
  } catch {
    return null;
  }
}

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isAuthUser(parsed)) {
      return parsed;
    }
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    return null;
  } catch {
    return null;
  }
}

function persistAuth(token: string | null, user: AuthUser | null): void {
  try {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    }

    if (user) {
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  } catch {
    // Ignore storage quota / private-browsing failures
  }
}

const initialToken = readStoredToken();
const initialUser = initialToken ? readStoredUser() : null;

const initialState: AuthState = {
  token: initialToken,
  user: initialUser,
  isAuthenticated: Boolean(initialToken),
  isHydrated: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ token: string; user: AuthUser }>,
    ) {
      const normalizedToken = action.payload.token.trim();
      state.token = normalizedToken || null;
      state.user = normalizedToken ? action.payload.user : null;
      state.isAuthenticated = Boolean(normalizedToken);
      state.isHydrated = true;
      persistAuth(state.token, state.user);
    },
    setAuthUser(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
      state.isHydrated = true;
      persistAuth(state.token, action.payload);
    },
    setAuthHydrating(state, action: PayloadAction<boolean>) {
      state.isHydrated = !action.payload;
    },
    clearAuth(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isHydrated = true;
      persistAuth(null, null);
    },
  },
});

export const { setCredentials, setAuthUser, setAuthHydrating, clearAuth } =
  authSlice.actions;

export default authSlice.reducer;
