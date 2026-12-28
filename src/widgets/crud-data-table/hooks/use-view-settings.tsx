"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef } from "react";

import { useCrudDataTableStore } from "@/features/crud-data-table";
import {
  isPopulatedString,
  readLocalStorage,
  writeLocalStorage,
} from "@/shared/libs";

import { DataTableProps, DataTableRow } from "../data-table";
import { TableViewState, TableViewStateUpdate } from "../header";
import { getColumnKey } from "../helpers";

const UUID_PATTERN =
  /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i;

function isDetailPage(pathname: string): boolean {
  return UUID_PATTERN.test(pathname);
}

function getParentPath(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return `/${segments[0] || ""}`;
  return `/${segments.slice(0, -1).join("/")}`;
}

/**
 * The area a page belongs to. A detail page reports its list page, so drilling
 * into a row keeps the list's view state alive — and restores it on the way
 * back — while moving to another area clears it.
 */
function getStorageKey(pathname: string): string {
  return isDetailPage(pathname) ? getParentPath(pathname) : pathname;
}

/**
 * Identity of a single table's stored view state. Unlike the area key above it
 * is built from the *real* pathname, so a table embedded in a detail page never
 * shares an entry with the list table it happens to have the same columns as.
 * `title` separates sibling tables on one page (e.g. "Heads" and "Childs"), the
 * column signature separates tables that differ only by their columns. Every
 * key still starts with the area key, so leaving the area clears them all.
 */
function getTableStorageKey<TData extends DataTableRow<TData>, TValue>(
  pathname: string,
  title: string | undefined,
  defaultVisibleColumns: DataTableProps<TData, TValue>["columns"],
  orderedColumns: DataTableProps<TData, TValue>["columns"],
  columns: DataTableProps<TData, TValue>["columns"]
): string {
  return [
    pathname,
    title,
    getColumnSignature(defaultVisibleColumns, orderedColumns, columns),
  ]
    .filter(isPopulatedString)
    .join("::");
}

function getColumnSignature<TData extends DataTableRow<TData>, TValue>(
  defaultVisibleColumns: DataTableProps<TData, TValue>["columns"],
  orderedColumns: DataTableProps<TData, TValue>["columns"],
  columns: DataTableProps<TData, TValue>["columns"]
): string {
  const storageColumns = defaultVisibleColumns.length
    ? defaultVisibleColumns
    : columns.length
      ? columns
      : orderedColumns;

  return storageColumns.map(getColumnKey).join("|");
}

/**
 * The column layout the user set up — shown, order, pinned, widths. Unlike the
 * rest of the view state (search, filters, sort, grouping: the work at hand),
 * it is a preference: kept in this browser across reloads and areas.
 */
type ColumnPrefs = Pick<
  TableViewState,
  "visibleKeys" | "orderKeys" | "pinnedKeys" | "columnWidths"
>;

const COLUMN_PREF_FIELDS = [
  "visibleKeys",
  "orderKeys",
  "pinnedKeys",
  "columnWidths",
] as const satisfies readonly (keyof ColumnPrefs)[];

/**
 * Shared by every page showing the same table — same title, same columns —
 * so a twin's WT001 keeps one layout across twins. A change in the columns
 * the table offers starts over from its preset.
 */
function getColumnPrefsStorageKey(
  title: string | undefined,
  signature: string
): string {
  return ["crud-table-columns", title, signature]
    .filter(isPopulatedString)
    .join("::");
}

function pickColumnPrefs(
  updates: TableViewStateUpdate
): Partial<ColumnPrefs> | undefined {
  const prefs: Partial<ColumnPrefs> = {};
  let found = false;
  for (const field of COLUMN_PREF_FIELDS) {
    if (field in updates) {
      Object.assign(prefs, { [field]: updates[field] });
      found = true;
    }
  }
  return found ? prefs : undefined;
}

function getInitialState<TData extends DataTableRow<TData>, TValue>(
  savedState: TableViewState | null,
  hasNavigatedToNewPage: boolean,
  defaultVisibleColumns: DataTableProps<TData, TValue>["columns"],
  orderedColumns: DataTableProps<TData, TValue>["columns"],
  defaultLayoutMode: "grid" | "list",
  defaultGroupFieldKeys?: string[]
): TableViewState {
  const defaultVisibleKeys = defaultVisibleColumns?.map(getColumnKey) ?? [];
  const defaultOrderKeys = orderedColumns?.map(getColumnKey) ?? [];

  return {
    query: hasNavigatedToNewPage ? "" : (savedState?.query ?? ""),
    filters: hasNavigatedToNewPage ? {} : (savedState?.filters ?? {}),
    visibleKeys: hasNavigatedToNewPage
      ? defaultVisibleKeys
      : (savedState?.visibleKeys ?? defaultVisibleKeys),
    orderKeys: hasNavigatedToNewPage
      ? defaultOrderKeys
      : (savedState?.orderKeys ?? defaultOrderKeys),
    groupByKey: hasNavigatedToNewPage ? undefined : savedState?.groupByKey,
    // A grouping the user picked (or cleared) wins over the table's default.
    groupFieldKeys: hasNavigatedToNewPage
      ? defaultGroupFieldKeys
      : (savedState?.groupFieldKeys ?? defaultGroupFieldKeys),
    layoutMode: hasNavigatedToNewPage
      ? defaultLayoutMode
      : (savedState?.layoutMode ?? defaultLayoutMode),
    sort: hasNavigatedToNewPage ? undefined : savedState?.sort,
    pinnedKeys: hasNavigatedToNewPage ? undefined : savedState?.pinnedKeys,
    columnWidths: hasNavigatedToNewPage ? undefined : savedState?.columnWidths,
  };
}

type ViewSettingsAction =
  | { kind: "update"; updates: TableViewStateUpdate }
  | { kind: "reset"; state: TableViewState };

type ViewSettingsOptions<TData extends DataTableRow<TData>, TValue> = {
  defaultVisibleColumns?: DataTableProps<TData, TValue>["columns"];
  orderedColumns?: DataTableProps<TData, TValue>["columns"];
  columns?: DataTableProps<TData, TValue>["columns"];
  defaultLayoutMode?: "grid" | "list";
  /** The table's heading — part of its storage identity, see above. */
  title?: string;
  /** Group levels applied until the user picks their own. */
  defaultGroupFieldKeys?: string[];
};

export function useViewSettings<TData extends DataTableRow<TData>, TValue>({
  defaultVisibleColumns = [],
  orderedColumns = [],
  columns = [],
  defaultLayoutMode = "grid",
  title,
  defaultGroupFieldKeys,
}: ViewSettingsOptions<TData, TValue> = {}) {
  const store = useCrudDataTableStore();
  const pathname = usePathname();

  const storageKey = getStorageKey(pathname);
  const tableStorageKey = getTableStorageKey(
    pathname,
    title,
    defaultVisibleColumns,
    orderedColumns,
    columns
  );
  const columnPrefsKey = getColumnPrefsStorageKey(
    title,
    getColumnSignature(defaultVisibleColumns, orderedColumns, columns)
  );
  const lastStorageKey = store.getLastBasePath();
  const hasNavigatedToNewPage = Boolean(
    lastStorageKey && lastStorageKey !== storageKey
  );
  const savedState = hasNavigatedToNewPage ? null : store.get(tableStorageKey);

  const [viewSettings, dispatch] = useReducer(
    (state: TableViewState, action: ViewSettingsAction): TableViewState => {
      if (action.kind === "reset") return action.state;

      const { updates } = action;
      return {
        ...state,
        ...updates,
        ...(updates.filters === null ? { filters: {} } : {}),
      } as TableViewState;
    },
    getInitialState(
      savedState,
      hasNavigatedToNewPage,
      defaultVisibleColumns,
      orderedColumns,
      defaultLayoutMode,
      defaultGroupFieldKeys
    )
  );

  // The update is stored under the key of the moment it is made, not inside
  // the reducer: React may run a queued update on a later render, after the
  // key changed (WT001 gets its class columns only after the first render),
  // which filed the first render's static-only visible columns under the full
  // column set — on the next read, half the columns vanished.
  const tableStorageKeyRef = useRef(tableStorageKey);
  tableStorageKeyRef.current = tableStorageKey;
  // The provider rebuilds its store object on each of its renders; through a
  // ref the callback stays stable for the memos that depend on it.
  const storeRef = useRef(store);
  storeRef.current = store;

  const columnPrefsKeyRef = useRef(columnPrefsKey);
  columnPrefsKeyRef.current = columnPrefsKey;

  const updateViewSettings = useCallback((updates: TableViewStateUpdate) => {
    storeRef.current.set(tableStorageKeyRef.current, updates);
    dispatch({ kind: "update", updates });

    const prefs = pickColumnPrefs(updates);
    if (prefs) {
      const key = columnPrefsKeyRef.current;
      // An `undefined` field (Reset's pinnedKeys) drops out of the JSON: the
      // preset applies again.
      writeLocalStorage(key, {
        ...readLocalStorage<Partial<ColumnPrefs>>(key, {}),
        ...prefs,
      });
    }
  }, []);

  // The storage key includes the column signature, and some tables (WT001)
  // only get part of their columns on the first render — the rest arrive once
  // the twin class fields are fetched. When the key changes, the state still
  // holds what was read under the old key (e.g. only the static columns as
  // visible), so re-read it from the entry the table really belongs to.
  const loadedStorageKeyRef = useRef(tableStorageKey);
  useEffect(() => {
    if (loadedStorageKeyRef.current === tableStorageKey) return;
    loadedStorageKeyRef.current = tableStorageKey;

    dispatch({
      kind: "reset",
      state: getInitialState(
        savedState,
        hasNavigatedToNewPage,
        defaultVisibleColumns,
        orderedColumns,
        defaultLayoutMode,
        defaultGroupFieldKeys
      ),
    });
  }, [tableStorageKey]);

  // The saved layout is applied after mounting, not in the first render: the
  // server has no localStorage, and the first client render must match it.
  // After the reset above, which re-reads the in-memory entry only.
  useEffect(() => {
    const prefs = readLocalStorage<Partial<ColumnPrefs> | null>(
      columnPrefsKey,
      null
    );
    if (!prefs) return;

    storeRef.current.set(tableStorageKeyRef.current, prefs);
    dispatch({ kind: "update", updates: prefs });
  }, [columnPrefsKey]);

  useEffect(() => {
    if (hasNavigatedToNewPage && lastStorageKey) {
      store.clearByPrefix(lastStorageKey);
    }
    store.setLastBasePath(storageKey);
  }, [storageKey, hasNavigatedToNewPage, lastStorageKey, store]);

  useEffect(() => {
    if (
      defaultVisibleColumns &&
      !savedState?.visibleKeys &&
      !hasNavigatedToNewPage &&
      // A saved layout is applied instead (see above).
      !readLocalStorage<Partial<ColumnPrefs>>(columnPrefsKey, {}).visibleKeys
    ) {
      updateViewSettings({
        visibleKeys: defaultVisibleColumns.map(getColumnKey),
      });
    }
  }, [defaultVisibleColumns?.map(getColumnKey).join(",")]);

  return { viewSettings, updateViewSettings };
}
