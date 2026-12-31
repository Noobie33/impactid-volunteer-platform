import { jwtDecode } from "jwt-decode";

const STORAGE_KEY = "impactid_user_cache";

export interface CachedUser {
  id: string;
  email: string;
  role: "VOLUNTEER" | "ORGANIZATION" | "ADMINISTRATOR";
  status: "ACTIVE" | "SUSPENDED";
  displayName: string;
  bio?: string | null;
  sharingEnabled?: boolean;
  shareToken?: string | null;
}

export const bearerToken = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("logged_in_info");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.access_token ?? null;
  } catch {
    return null;
  }
};

export const login = (data: CachedUser) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
};

export const logout = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("logged_in_info");
  } catch {
    // ignore
  }
};

export const getCachedUser = (): CachedUser | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CachedUser) : null;
  } catch {
    return null;
  }
};

export const getCurrentUserInfo = () => {
  const token = bearerToken();
  if (!token) return getCachedUser();
  try {
    return jwtDecode(token);
  } catch {
    return getCachedUser();
  }
};
