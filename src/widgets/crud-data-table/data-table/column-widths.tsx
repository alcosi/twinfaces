"use client";

import { ReactNode, createContext, useContext } from "react";

/** Column widths the user set by dragging, by column id, in pixels. */
export type ColumnWidths = Record<string, number>;

type ColumnWidthsContextValue = {
  widths: ColumnWidths;
  /** Sets a column's width; `undefined` gives the column back its own width. */
  onWidthChange: (columnId: string, width: number | undefined) => void;
};

const ColumnWidthsContext = createContext<ColumnWidthsContextValue | null>(
  null
);

/**
 * Makes the grid header's columns resizable. The widths live with whoever
 * provides them (the table's view settings), so they survive the header
 * remounting on a refetch, a page change or switching to the grouped view.
 * Without a provider the columns keep their own widths and show no handles.
 */
export function ColumnWidthsProvider({
  widths,
  onWidthChange,
  children,
}: ColumnWidthsContextValue & { children: ReactNode }) {
  return (
    <ColumnWidthsContext.Provider value={{ widths, onWidthChange }}>
      {children}
    </ColumnWidthsContext.Provider>
  );
}

export function useColumnWidths() {
  return useContext(ColumnWidthsContext);
}
