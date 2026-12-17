import { redirect } from "next/navigation";

import { PERSONNEL_MENU_KEY } from "@/shared/config";
import { PersonnelUsersTable } from "@/widgets/tables/users/personnel-users-table";

type Props = {
  params: Promise<{
    pageKey: string;
  }>;
};

/**
 * Legacy `/workspace/{menu slug}` links: user-area pages now live at the short
 * route `/{menu slug}` (resolved by alias, then through the menu).
 */
export default async function Page(props: Props) {
  const { pageKey } = await props.params;

  // Personnel is a real-user-accounts screen backed by the domain users
  // endpoint, not a twin page (until the backend models it as a PAGE twin).
  if (pageKey === PERSONNEL_MENU_KEY) return <PersonnelUsersTable />;

  redirect(`/${encodeURIComponent(pageKey)}`);
}
