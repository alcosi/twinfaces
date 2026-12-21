import { notFound } from "next/navigation";

import { TwinPageScreen } from "@/screens/twin-page";

type Props = {
  params: Promise<{
    pageAlias: string;
  }>;
};

/**
 * Short route `/{alias}`: a first path segment that is not a reserved route
 * is a twin alias — normally of a PAGE twin; a twin of any other class is
 * moved to `/browse/{alias}` by the page's URL normalization.
 */
export default async function Page(props: Props) {
  const { pageAlias } = await props.params;

  // File requests (`/favicon.ico`, `/robots.txt`…) land here too: aliases
  // have no dots, so don't spend backend calls on them.
  if (pageAlias.includes(".")) notFound();

  // The screen resolves the twin (404 for an unknown alias).
  return <TwinPageScreen twinRef={pageAlias} />;
}
