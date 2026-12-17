"use client";

import { House } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { Fragment } from "react";

import { FaceNB001BreadcrumbsItem } from "@/entities/face";
import { buildTwinBrowseUrl } from "@/entities/twin";
import { isPopulatedString } from "@/shared/libs";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui";

import { DropCacheButton } from "../drop-cache-button";
import { ThemeToggle } from "../theme-toggle";

type Props = {
  /** NB001 breadcrumbs of the current twin, already in `order`. */
  items: FaceNB001BreadcrumbsItem[];
  /** The current twin, appended as the last, non-clickable crumb. */
  currentLabel: string;
};

export function TwinBreadcrumbHeader({ items, currentLabel }: Props) {
  return (
    <header className="border-border bg-background sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b pr-0 pl-4 md:pl-6">
      <div className="flex items-center">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <Link href="/">
                <House className="h-4 w-4" />
              </Link>
            </BreadcrumbItem>

            {items.map((item) => (
              <Fragment key={item.id}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <CrumbContent item={item} />
                </BreadcrumbItem>
              </Fragment>
            ))}

            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage
                title={currentLabel}
                className="max-w-48 truncate font-semibold"
              >
                {currentLabel}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex gap-6">
        <DropCacheButton />
        <ThemeToggle />
      </div>
    </header>
  );
}

function CrumbContent({ item }: { item: FaceNB001BreadcrumbsItem }) {
  const content = (
    <>
      {isPopulatedString(item.iconUrl) && (
        <Image
          src={item.iconUrl}
          alt=""
          width={16}
          height={16}
          className="mr-2 dark:invert"
        />
      )}
      <span className="max-w-48 truncate">{item.label}</span>
    </>
  );

  // A twin pointer that resolved to nothing: plain text, no link.
  if (!isPopulatedString(item.targetTwinId)) {
    return (
      <span title={item.label} className="flex items-center">
        {content}
      </span>
    );
  }

  return (
    <Link
      href={buildTwinBrowseUrl(item.targetTwinId)}
      title={item.label}
      className="flex items-center"
    >
      {content}
    </Link>
  );
}
