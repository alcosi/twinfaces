"use client";

import { useRouter } from "next/navigation";

import { FaceTC001ViewRs as FaceTC, FaceWT001 } from "@/entities/face";
import { TwinClassField } from "@/entities/twin-class-field";
import { Twin_DETAILED } from "@/entities/twin/server";
import { PlatformArea } from "@/shared/config";

import { TwinsTable, TwinsTableGroupField } from "../../../../tables";
import { WT001Filter, useWT001Filters } from "./use-wt001-filters";

const NO_FILTERS: WT001Filter[] = [];

type WT001ClientProps<T extends FaceTC = FaceTC> = {
  title?: string;
  /** Deprecated by the backend; only a fallback for the column fields. */
  baseTwinClassId?: string;
  twinClassFields?: TwinClassField[];
  enabledColumns?: FaceWT001["columns"];
  /** Absent when the face configures none — the table builds its own. */
  filters?: WT001Filter[];
  /** Absent when the face configures none — every supported field is offered. */
  groupFields?: TwinsTableGroupField[];
  defaultGroupFieldIds: string[];
  showCreateButton?: boolean;
  isAdmin: boolean;
  modalCreateData?: T;
  searchId?: string;
  searchParams?: Record<string, string>;
};

export function WT001Client<T extends FaceTC = FaceTC>({
  title,
  baseTwinClassId,
  twinClassFields,
  enabledColumns,
  filters,
  groupFields,
  defaultGroupFieldIds,
  showCreateButton,
  isAdmin,
  modalCreateData,
  searchId,
  searchParams,
}: WT001ClientProps<T>) {
  const router = useRouter();
  const filterPanel = useWT001Filters({
    filters: filters ?? NO_FILTERS,
    searchParams,
  });

  function handleRowClick(row: Twin_DETAILED) {
    router.push(`/${PlatformArea.browse}/${row.id}`);
  }

  return (
    <TwinsTable
      title={title}
      baseTwinClassId={baseTwinClassId}
      twinClassFields={twinClassFields}
      enabledColumns={enabledColumns}
      filterPanel={filters ? filterPanel : undefined}
      groupFields={groupFields}
      defaultGroupFieldIds={defaultGroupFieldIds}
      showCreateButton={showCreateButton}
      resourceNavigationEnabled={isAdmin}
      modalCreateData={modalCreateData}
      searchId={searchId}
      searchParams={searchParams}
      onRowClick={handleRowClick}
      getRowHref={(row) => `/${PlatformArea.browse}/${row.id}`}
    />
  );
}
