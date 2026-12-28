"use client";

import { useRouter } from "next/navigation";
import { ComponentProps } from "react";

import { FaceWT001 } from "@/entities/face";
import { TwinClassField } from "@/entities/twin-class-field";
import { buildTwinUrl } from "@/entities/twin/libs/url";
import { Twin_DETAILED } from "@/entities/twin/server";
import { InPlaceEditContextProvider } from "@/features/inPlaceEdit";

import { KnownFieldObjectsProvider } from "../../../../form-fields";
import { TwinsTable, TwinsTableGroupField } from "../../../../tables";
import type { WT001CreateFormModel } from "./create-form/model";
import { useWT001CreateSheet } from "./create-form/use-create-sheet";
import { WT001Filter, useWT001Filters } from "./use-wt001-filters";

const NO_FILTERS: WT001Filter[] = [];

type WT001ClientProps = {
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
  defaultViewMode?: FaceWT001["defaultViewMode"];
  /** Create forms of the table; none — no create UI. */
  createForms: WT001CreateFormModel[];
  isAdmin: boolean;
  searchId?: string;
  searchParams?: Record<string, string>;
  /** The twins, users and options behind the create forms' presets. */
  presetObjects?: ComponentProps<typeof KnownFieldObjectsProvider>["objects"];
};

export function WT001Client({
  title,
  baseTwinClassId,
  twinClassFields,
  enabledColumns,
  filters,
  groupFields,
  defaultGroupFieldIds,
  defaultViewMode,
  createForms,
  isAdmin,
  searchId,
  searchParams,
  presetObjects,
}: WT001ClientProps) {
  const router = useRouter();
  const filterPanel = useWT001Filters({ filters: filters ?? NO_FILTERS });
  const createSheet = useWT001CreateSheet(createForms);

  // Straight to the canonical URL (alias), as the menu does: through
  // `/browse/{id}` the address bar showed the id first and was then swapped.
  function handleRowClick(row: Twin_DETAILED) {
    const url = buildTwinUrl(row);
    if (url) router.push(url);
  }

  return (
    // One cell editor open at a time across the table.
    <KnownFieldObjectsProvider objects={presetObjects}>
      <InPlaceEditContextProvider>
        <TwinsTable
          title={title}
          baseTwinClassId={baseTwinClassId}
          twinClassFields={twinClassFields}
          enabledColumns={enabledColumns}
          filterPanel={filters ? filterPanel : undefined}
          groupFields={groupFields}
          defaultGroupFieldIds={defaultGroupFieldIds}
          defaultViewMode={defaultViewMode}
          createSheet={createSheet}
          showCreateButton={Boolean(createSheet)}
          resourceNavigationEnabled={isAdmin}
          searchId={searchId}
          searchParams={searchParams}
          onRowClick={handleRowClick}
          getRowHref={(row) => buildTwinUrl(row)}
          // Jira-style: editable cells edit in place, the rest open the twin.
          inlineEdit
        />
      </InPlaceEditContextProvider>
    </KnownFieldObjectsProvider>
  );
}
