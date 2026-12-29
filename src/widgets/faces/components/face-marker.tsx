import { ReactNode } from "react";

/**
 * Marks where a face (a page or a widget) starts in the DOM, so it can be
 * found in the browser's element tree: data-face-type="WT001"
 * data-face-id="…". It takes no box of its own (`display: contents`), so the
 * face stays the item of whatever grid or flex row holds it.
 */
export function FaceMarker({
  type,
  id,
  children,
}: {
  /** The face's component, e.g. "PG002" or "WT001"; unknown if it failed. */
  type?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="contents" data-face-type={type} data-face-id={id}>
      {children}
    </div>
  );
}
