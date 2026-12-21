import type { ComponentType } from "react";
import type { Control, Resolver } from "react-hook-form";
import type { ZodType } from "zod";

/**
 * Entities a combobox can offer to create on the spot, when the option the
 * user is after isn't in the list yet. Only entities whose create form already
 * exists in the project belong here — see `CASCADE_CREATE_DEFINITIONS`.
 *
 * Kept import-free on purpose: `auto-field` references these types, and pulling
 * the registry (and with it every create form) in from there would be a cycle.
 */
export type CascadeCreateEntity =
  | "datalist"
  | "datalistOption"
  | "factory"
  | "factoryConditionSet"
  | "factoryMultiplier"
  | "factoryPipeline"
  | "permission"
  | "twinClass"
  | "twinClassField"
  | "twinFlow"
  | "twinStatus"
  | "twinTrigger"
  | "validatorSet";

/**
 * How the cascade panel creates something: heading, form, validation and the
 * create call. Type-only imports keep this module free of runtime ones.
 */
export interface CascadeCreateDefinition {
  /** Panel heading, e.g. "Create pipeline". */
  title: string;
  schema?: ZodType<any, any, any>;
  /** Used instead of `schema` when validation depends on the values. */
  resolver?: Resolver<any>;
  defaultValues: Record<string, unknown>;
  /**
   * Hook returning the submit handler. It has to resolve to the id of what was
   * just created — that is what gets selected back in the combobox.
   */
  useCreate: () => (values: any) => Promise<string | undefined>;
  FormFields: ComponentType<{ control: Control<any> }>;
}

export type CascadeCreateConfig = {
  /** A registered entity — see `CASCADE_CREATE_DEFINITIONS`. */
  entity?: CascadeCreateEntity;
  /**
   * A create form described by its caller (e.g. a WT001 chain create form,
   * which comes from the widget config); used instead of `entity`.
   */
  definition?: CascadeCreateDefinition;
  /**
   * Seeds the nested create form — e.g. a pipeline created from a step's
   * "Pipeline" field can start out inside the step's own factory.
   */
  defaultValues?: Record<string, unknown>;
};
