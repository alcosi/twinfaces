import { TwinPageScreen } from "@/screens/twin-page";

type Props = {
  params: Promise<{
    /** Twin id (UUID) or alias. */
    twinRef: string;
  }>;
};

export default async function Page(props: Props) {
  const { twinRef } = await props.params;

  return <TwinPageScreen twinRef={twinRef} />;
}
