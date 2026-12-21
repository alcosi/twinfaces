"use client";

import { RefreshCw } from "lucide-react";

import { useSystemAppInfo } from "@/entities/system";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

import { TableCard, ViewState } from "./shared";

export function SystemInfoView() {
  const { data, loading, error, reload } = useSystemAppInfo();
  const attributes = Object.entries(data?.attributes ?? {}).sort(([a], [b]) =>
    a.localeCompare(b)
  );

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

      <ViewState loading={loading} error={error} empty={!attributes.length}>
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-1/3">Name</TableHead>
                <TableHead>Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attributes.map(([name, value]) => (
                <TableRow key={name}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell className="break-all">{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </ViewState>
    </div>
  );
}
