"use client";

import { PropsWithChildren, createContext, useContext } from "react";

import { DomainUser } from "../../api";

const CurrentUserContext = createContext<DomainUser | undefined>(undefined);

/**
 * The signed-in domain user, loaded once by the server layout and read by any
 * client component below it (e.g. the header user menu).
 */
export function CurrentUserProvider({
  user,
  children,
}: PropsWithChildren<{ user?: DomainUser }>) {
  return (
    <CurrentUserContext.Provider value={user}>
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser(): DomainUser | undefined {
  return useContext(CurrentUserContext);
}
