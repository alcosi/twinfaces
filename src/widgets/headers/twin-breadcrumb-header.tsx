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

import { HEADER_CLASS, HeaderActions } from "./header-actions";

type Props = {
  /** NB001 breadcrumbs of the current twin, already in `order`. */
  items: FaceNB001BreadcrumbsItem[];
  /** The current twin, appended as the last, non-clickable crumb. */
  currentLabel: string;
  /** Id of the current twin: when the NB001 trail already ends at it, that
   * crumb is the current page and the name is not appended again. */
  currentTwinId?: string;
};

export function TwinBreadcrumbHeader({
  items,
  currentLabel,
  currentTwinId,
}: Props) {
  const endsAtCurrent =
    isPopulatedString(currentTwinId) &&
    items.at(-1)?.targetTwinId === currentTwinId;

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

            {items.map((item, index) => (
              <Fragment key={item.id}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {endsAtCurrent && index === items.length - 1 ? (
                    <BreadcrumbPage
                      title={item.label}
                      className="max-w-48 truncate"
                    >
                      {item.label}
                    </BreadcrumbPage>
                  ) : (
                    <CrumbContent item={item} />
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}

            {!endsAtCurrent && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage
                    title={currentLabel}
                    className="max-w-48 truncate"
                  >
                    {currentLabel}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <HeaderActions />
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
      href={item.targetUrl ?? buildTwinBrowseUrl(item.targetTwinId)}
      title={item.label}
      className="flex items-center"
    >
      {content}
    </Link>
  );
}
