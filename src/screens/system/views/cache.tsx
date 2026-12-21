"use client";

import { DatabaseZap, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useDropCache, useSystemCachesInfo } from "@/entities/system";
import { usePermissionsAccess } from "@/shared/libs/hooks/use-permissions-access";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

import { TableCard, ViewState, formatNumber } from "./shared";

const SYSTEM_CACHE_EVICT_KEY = "SYSTEM_CACHE_EVICT";
/** Marks the "drop all" action in the pending state. */
const ALL_CACHES = "*";

export function SystemCacheView() {
  const { data, loading, error, reload } = useSystemCachesInfo();
  const { dropCache } = useDropCache();
  const { hasPermissionKey } = usePermissionsAccess();
  const [pending, setPending] = useState<string>();

  const canEvict = hasPermissionKey(SYSTEM_CACHE_EVICT_KEY);
  const caches = [...(data?.caches ?? [])].sort((a, b) =>
    (a.cacheName ?? "").localeCompare(b.cacheName ?? "")
  );

  async function evict(cacheName?: string) {
    setPending(cacheName ?? ALL_CACHES);

    try {
      await dropCache(cacheName);
      toast.success(
        cacheName ? `Cache "${cacheName}" dropped` : "All caches dropped"
      );
      await reload();
    } catch (e) {
      console.error("Failed to drop cache:", e);
      toast.error("Failed to drop cache");
    } finally {
      setPending(undefined);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="toolbar"
          IconComponent={RefreshCw}
          onClick={reload}
          loading={loading && !pending}
          title="Refresh"
        />
        {canEvict && (
          <Button
            IconComponent={DatabaseZap}
            onClick={() => evict()}
            loading={pending === ALL_CACHES}
            disabled={Boolean(pending)}
          >
            Drop all caches
          </Button>
        )}
      </div>

      <ViewState loading={loading} error={error} empty={!caches.length}>
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cache</TableHead>
                <TableHead className="w-40 text-right">Items</TableHead>
                <TableHead className="w-40 text-right">Size, MB</TableHead>
                {canEvict && <TableHead className="w-32" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {caches.map((cache) => (
                <TableRow key={cache.cacheName}>
                  <TableCell className="font-medium break-all">
                    {cache.cacheName}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(cache.itemsCount)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(cache.sizeInMb)}
                  </TableCell>
                  {canEvict && (
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => evict(cache.cacheName)}
                        loading={pending === cache.cacheName}
                        disabled={!cache.cacheName || Boolean(pending)}
                      >
                        Drop
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </ViewState>
    </div>
  );
}
