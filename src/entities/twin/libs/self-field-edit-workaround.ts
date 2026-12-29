/**
 * WORKAROUND — editing the twin's own `name` and `description` in place.
 *
 * The backend reports per-field editability in the twin's `fieldsMap`, but
 * `name` and `description` are not in it yet, so they never come back as
 * editable. Until it sends them, a twin that can be edited at all — it has the
 * EDIT action, or at least one of its fields is editable — lets them be
 * edited too. Once `fieldsMap` carries them, the backend's answer wins.
 *
 * Used by the inline editing of WT001 (table cells) and WT011 (form fields).
 *
 * To roll back: set SELF_FIELD_EDIT_WORKAROUND_ENABLED to false. To remove it
 * for good: delete this file and its call sites — search the code for
 * `isSelfFieldEditableByWorkaround`.
 */
export const SELF_FIELD_EDIT_WORKAROUND_ENABLED = true;

const WORKAROUND_FIELD_KEYS: ReadonlySet<string> = new Set([
  "name",
  "description",
]);

type EditableTwin = {
  actions?: string[];
  fieldsMap?: Record<string, { key?: string; editable?: boolean }>;
};

export function isSelfFieldEditableByWorkaround(
  twin: EditableTwin,
  key: string | undefined,
  { canEdit = false }: { canEdit?: boolean } = {}
): boolean {
  if (!SELF_FIELD_EDIT_WORKAROUND_ENABLED) return false;
  if (!key || !WORKAROUND_FIELD_KEYS.has(key)) return false;

  const fields = Object.values(twin.fieldsMap ?? {});

  // The backend already reports this field: nothing to work around.
  const reported = fields.find((field) => field.key === key)?.editable;
  if (reported !== undefined) return reported;

  return (
    canEdit ||
    (twin.actions?.includes("EDIT") ?? false) ||
    fields.some((field) => field.editable === true)
  );
}
