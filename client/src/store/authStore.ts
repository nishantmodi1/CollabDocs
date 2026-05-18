import { create } from "zustand";
import type { AuthState, User } from "../types/auth";

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,

  // called after login/signup
  setAuth: (user: User, token: string) => set({
    user,
    accessToken: token,
    isAuthenticated: true,
  }),

  //called when token is refreshed
  setToken: (token: string) => set({
    accessToken: token
  }),

  //called on logout
  logout: () => set({
    user: null,
    accessToken: null,
    isAuthenticated: false,
  }) 
}))