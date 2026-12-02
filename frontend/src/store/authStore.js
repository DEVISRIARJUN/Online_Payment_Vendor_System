import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setAuth: ({ user, access, refresh }) =>
        set({
          user,
          accessToken: access,
          refreshToken: refresh,
        }),
      updateUser: (user) => set({ user }),
      setTokens: ({ access, refresh }) =>
        set((state) => ({
          accessToken: access,
          refreshToken: refresh || state.refreshToken,
        })),
      logout: () => set({ user: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: "bookifypro-auth",
    }
  )
);
