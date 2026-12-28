import { useCallback, useContext } from "react";

import { PrivateApiContext } from "@/shared/api";

import { WorklogCreate, WorklogUpdate } from "../types";

export const useWorklogMutations = () => {
  const api = useContext(PrivateApiContext);

  const createWorklog = useCallback(
    async (worklog: WorklogCreate) => {
      const { error } = await api.worklog.create([worklog]);
      if (error) throw new Error("Failed to log time due to API error");
    },
    [api]
  );

  const updateWorklog = useCallback(
    async (worklog: WorklogUpdate) => {
      const { error } = await api.worklog.update([worklog]);
      if (error) throw new Error("Failed to update worklog due to API error");
    },
    [api]
  );

  const deleteWorklog = useCallback(
    async (id: string) => {
      const { error } = await api.worklog.remove([id]);
      if (error) throw new Error("Failed to delete worklog due to API error");
    },
    [api]
  );

  return { createWorklog, updateWorklog, deleteWorklog };
};
