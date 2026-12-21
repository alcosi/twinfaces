import { ReactNode } from "react";

import { Skeleton } from "@/shared/ui";

const MB = 1024 * 1024;

/** Bytes as megabytes, e.g. `512.3 MB`; `—` when unknown or negative (JVM "undefined"). */
export function formatMemory(bytes: number | undefined): string {
  if (bytes === undefined || bytes < 0) return "—";

  return `${(bytes / MB).toLocaleString(undefined, { maximumFractionDigits: 1 })} MB`;
}

export function formatNumber(value: number | undefined): string {
  return value === undefined ? "—" : value.toLocaleString();
}

type ViewStateProps = {
  loading: boolean;
  error?: unknown;
  empty: boolean;
  children: ReactNode;
};

/** Loading skeleton, error and empty states shared by the system tabs. */
export function ViewState({ loading, error, empty, children }: ViewStateProps) {
  if (loading && empty) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="text-destructive py-6 text-center">
        Failed to load data. You may not have access to it.
      </p>
    );
  }

  if (empty) {
    return <p className="text-muted-foreground py-6 text-center">No data.</p>;
  }

  return <>{children}</>;
}

export function TableCard({ children }: { children: ReactNode }) {
  return (
    <div className="border-border overflow-hidden rounded-2xl border">
      {children}
    </div>
  );
}
