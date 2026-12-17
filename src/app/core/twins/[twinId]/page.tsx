import { notFound, redirect } from "next/navigation";

import { getAuthHeaders } from "@/entities/face";
import { isTwinIdRef } from "@/entities/twin/libs/url";
import { fetchTwinByAlias } from "@/entities/twin/server";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { TwinContextProvider } from "@/features/twin";
import { TwinScreen } from "@/screens/twin";
import { PlatformArea } from "@/shared/config";
import { isNotFoundError, safe } from "@/shared/libs";

type Props = {
  params: Promise<{
    /** Twin id (UUID) or alias. */
    twinId: string;
  }>;
};

export default async function Page(props: Props) {
  const { twinId: twinRef } = await props.params;

  if (!isTwinIdRef(twinRef)) {
    redirect(
      `/${PlatformArea.core}/twins/${await resolveTwinIdByAlias(twinRef)}`
    );
  }

  return (
    <TwinContextProvider twinId={twinRef}>
      <TwinScreen />
    </TwinContextProvider>
  );
}

// The admin twin screen works by id: an alias address is resolved once and
// replaced with the stable id form.
async function resolveTwinIdByAlias(twinAlias: string): Promise<string> {
  const header = await getAuthHeaders();
  const result = await safe(
    withRedirectOnUnauthorized(() =>
      fetchTwinByAlias(twinAlias, { header, query: { showTwinMode: "SHORT" } })
    )
  );

  if (!result.ok) {
    if (isNotFoundError(result.error)) notFound();

    throw result.error;
  }

  const { id } = result.data.twin;
  if (!id) notFound();

  return id;
}
