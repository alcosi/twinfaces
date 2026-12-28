"use client";

import { useEffect, useState } from "react";

import { User, useDomainUserSearchV1 } from "@/entities/user";

import { UserResourceLink } from "./resource-link";

// Users looked up by id, shared across links and re-renders.
const userCache = new Map<string, User>();

/**
 * A user link from nothing but the id — e.g. a group caption, where the count
 * endpoint returns ids only. Shows the id until the user is loaded.
 */
export function UserIdResourceLink({ id }: { id: string }) {
  const { searchUsers } = useDomainUserSearchV1();
  const [user, setUser] = useState<User | undefined>(() => userCache.get(id));

  useEffect(() => {
    if (userCache.has(id)) return;
    let active = true;

    searchUsers({
      filters: { userIdList: [id] },
      pagination: { pageIndex: 0, pageSize: 1 },
    })
      .then(({ data }) => {
        const found = data[0]?.user;
        if (!found) return;
        userCache.set(id, found);
        if (active) setUser(found);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [id, searchUsers]);

  return user ? <UserResourceLink data={user} withTooltip /> : <>{id}</>;
}
