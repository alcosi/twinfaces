"use client";

import { useCallback } from "react";

import { clientCookies, isServerRuntime } from "@/shared/libs";

import { AuthUser } from "./types";

type UseAuthUser = {
  authUser: AuthUser | null;
  setAuthUser: (user: AuthUser | null) => void;
  logout: () => void;
};
export function useAuthUser(): UseAuthUser {
  function getAuthUser(): AuthUser | null {
    if (isServerRuntime()) return null;

    const domainId = clientCookies.get("domainId");
    const userId = clientCookies.get("userId");

    return { domainId, userId };
  }

  const setAuthUser = useCallback((user: AuthUser | null) => {
    if (user) {
      clientCookies.set("authToken", `${user?.authToken}`, { path: "/" });
      clientCookies.set("domainId", `${user?.domainId}`, { path: "/" });
      clientCookies.set("userId", `${user?.userId}`, { path: "/" });
    }
  }, []);

  const logout = useCallback(() => {
    clientCookies.remove("authToken");
    clientCookies.remove("domainId");
    clientCookies.remove("userId");
    // Without this a later 401 would refresh the session straight back.
    clientCookies.remove("refreshToken");
  }, []);

  return {
    authUser: getAuthUser(),
    setAuthUser,
    logout,
  };
}
