"use client";

import { ReactNode, createContext, useContext, useMemo } from "react";

import { DataListOptionV1 } from "@/entities/datalist-option";
import { Twin } from "@/entities/twin/server";
import { DomainUser_DETAILED } from "@/entities/user";
import { RelatedObjects } from "@/shared/api";

type KnownObjects = Pick<
  RelatedObjects,
  "twinMap" | "userMap" | "dataListsOptionMap"
>;

const KnownObjectsContext = createContext<KnownObjects | undefined>(undefined);

/**
 * Objects the page already has (e.g. the twins, users and options behind the
 * presets of a create form, sent with its config): the twin field pickers
 * below show a value from here instead of fetching it by id.
 */
export function KnownFieldObjectsProvider({
  objects,
  children,
}: {
  objects?: KnownObjects;
  children: ReactNode;
}) {
  return (
    <KnownObjectsContext.Provider value={objects}>
      {children}
    </KnownObjectsContext.Provider>
  );
}

type GetById<T> = (id: string) => Promise<T | undefined>;

/** Wraps the pickers' `getById`: a known object first, the API otherwise. */
export function useKnownFieldObjects() {
  const known = useContext(KnownObjectsContext);

  return useMemo(
    () => ({
      // Pickers differ in how detailed a twin they list; the related twin
      // carries what a picker shows (name, alias, icon).
      twin:
        <T extends Twin>(getById: GetById<T>): GetById<T> =>
        async (id) =>
          (known?.twinMap?.[id] as T | undefined) ?? getById(id),
      option:
        (getById: GetById<DataListOptionV1>): GetById<DataListOptionV1> =>
        async (id) =>
          known?.dataListsOptionMap?.[id] ?? getById(id),
      // The user pickers list domain users: a known user is wrapped as one.
      user:
        (getById: GetById<DomainUser_DETAILED>): GetById<DomainUser_DETAILED> =>
        async (id) => {
          const user = known?.userMap?.[id];
          return user
            ? ({ userId: id, user } as DomainUser_DETAILED)
            : getById(id);
        },
    }),
    [known]
  );
}
