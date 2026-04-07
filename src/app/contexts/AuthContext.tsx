import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { apiPost, setAccessToken } from "../../lib/api";

/** 前端展示的用户信息（与 `/api/auth/login` 返回字段对齐，不含 token） */
interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio?: string;
  joinDate?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** 将接口返回行转为界面用的 User（补充静态占位 joinDate） */
function normalizeUser(row: {
  id: string;
  email: string;
  name: string;
  avatar: string;
  bio?: string;
}): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatar: row.avatar,
    bio: row.bio ?? "",
    joinDate: "March 2026",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  /** 调用后端登录，持久化 user 快照与 access_token */
  const login = async (email: string, _password: string) => {
    const row = await apiPost<{
      id: string;
      email: string;
      name: string;
      avatar: string;
      bio: string;
      access_token?: string;
    }>("/api/auth/login", { email, password: _password });
    const u = normalizeUser(row);
    setUser(u);
    localStorage.setItem("user", JSON.stringify(u));
    if (row.access_token) setAccessToken(row.access_token);
  };

  /** 注册成功后同样写入 token，后续 `/api/submissions/tool` 依赖 JWT */
  const signup = async (email: string, password: string, name: string) => {
    const row = await apiPost<{
      id: string;
      email: string;
      name: string;
      avatar: string;
      bio: string;
      access_token?: string;
    }>("/api/auth/signup", { email, password, name });
    const u = normalizeUser(row);
    setUser(u);
    localStorage.setItem("user", JSON.stringify(u));
    if (row.access_token) setAccessToken(row.access_token);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    setAccessToken(null);
  };

  /** 仅更新本地展示与 localStorage；若要持久化到服务器需另接 profile API */
  const updateProfile = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  /** 刷新页面后从 localStorage 恢复 user（token 仍在 access_token 键中） */
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
