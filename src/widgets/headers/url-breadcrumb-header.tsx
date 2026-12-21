"use client";

import { House } from "lucide-react";
import Link from "next/link";
import React from "react";

import { PlatformArea } from "@/shared/config";
import { cn, useRouteCrumbs } from "@/shared/libs";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/shared/ui";

import { HEADER_CLASS, HeaderActions } from "./header-actions";

export function UrlBreadcrumbHeader() {
  const breadcrumbs = useRouteCrumbs();

  const displayBreadcrumbs =
    breadcrumbs[0]?.label.toLowerCase() === PlatformArea.core ||
    breadcrumbs[0]?.label.toLowerCase() === PlatformArea.workspace
      ? breadcrumbs.slice(1)
      : breadcrumbs;

  return (
    <header className={HEADER_CLASS}>
      <div className="flex min-w-0 items-center">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link href="/">
                <House className="h-[18px] w-[18px]" />
              </Link>
            </BreadcrumbItem>
            {displayBreadcrumbs.map((item, index, array) => (
              <React.Fragment key={index}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <Link
                    href={item.href}
                    title={item.label}
                    className={cn(
                      "max-w-28 truncate capitalize",
                      index === array.length - 1 && "text-muted-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                </BreadcrumbItem>
              </React.Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <HeaderActions />
    </header>
  );
}
