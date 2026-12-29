import { Face_DETAILED, fetchFaceById } from "@/entities/face";
import { withRedirectOnUnauthorized } from "@/features/auth";
import { safe } from "@/shared/libs";

import { FaceMarker, StatusAlert } from "../components";
import { PGFaceProps } from "./types";
import { PG001, PG002 } from "./views";

const LAYOUT_MAP = {
  PG001,
  PG002,
} as const;

export async function LayoutRenderer(props: PGFaceProps) {
  const result = await safe(
    withRedirectOnUnauthorized(() =>
      fetchFaceById<Face_DETAILED>(props.pageFaceId, {
        query: { showFaceMode: "DETAILED" },
      })
    )
  );

  if (!result.ok) {
    return (
      <StatusAlert
        variant="error"
        message="Widget not found or inaccessible."
      />
    );
  }

  const pageFace = result.data;
  const componentName = pageFace.component;
  const Component = LAYOUT_MAP[componentName as keyof typeof LAYOUT_MAP];

  if (!Component) {
    return (
      <StatusAlert
        variant="warn"
        title="Unsupported page"
        message={`Page "${pageFace.name}" of component "${pageFace.component}"  is not supported.`}
        className="mt-4"
      />
    );
  }

  return (
    <FaceMarker type={componentName} id={props.pageFaceId}>
      <Component {...props} />
    </FaceMarker>
  );
}
