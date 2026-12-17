import { redirect } from "next/navigation";

import { buildTwinBrowseUrl } from "@/entities/twin/libs/url";

type Props = {
  params: Promise<{
    pageKey: string;
    twinId: string;
  }>;
};

/** Legacy `/workspace/{menu key}/{twinId}` links: a twin opens at `/browse/{twinId}`. */
export default async function Page(props: Props) {
  const { twinId } = await props.params;

  redirect(buildTwinBrowseUrl(twinId));
}
