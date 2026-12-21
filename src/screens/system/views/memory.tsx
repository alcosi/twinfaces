"use client";

import { RefreshCw } from "lucide-react";

import { useSystemMemoryInfo } from "@/entities/system";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

import { TableCard, ViewState, formatMemory } from "./shared";

export function SystemMemoryView() {
  const { data, loading, error, reload } = useSystemMemoryInfo();
  const memory = data?.memoryInfo ?? [];
  const pools = data?.memoryPoolInfo ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="toolbar"
          IconComponent={RefreshCw}
          onClick={reload}
          loading={loading}
          title="Refresh"
        />
      </div>

      <ViewState
        loading={loading}
        error={error}
        empty={!memory.length && !pools.length}
      >
        <div className="space-y-6">
          {memory.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-base font-medium">Memory</h3>
              <TableCard>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="w-40 text-right">Used</TableHead>
                      <TableHead className="w-40 text-right">
                        Committed
                      </TableHead>
                      <TableHead className="w-40 text-right">Max</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {memory.map((item) => (
                      <TableRow key={item.name}>
                        <TableCell className="font-medium">
                          {item.name}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMemory(item.used)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMemory(item.committed)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatMemory(item.max)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableCard>
            </section>
          )}

          {pools.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-base font-medium">Memory pools</h3>
              <TableCard>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pool</TableHead>
                      <TableHead className="w-40">Type</TableHead>
                      <TableHead className="w-40 text-right">Used</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pools.map((pool) => (
                      <TableRow key={pool.name}>
                        <TableCell className="font-medium">
                          {pool.name}
                        </TableCell>
                        <TableCell>{pool.type}</TableCell>
                        <TableCell className="text-right">
                          {formatMemory(pool.used)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableCard>
            </section>
          )}
        </div>
      </ViewState>
    </div>
  );
}
