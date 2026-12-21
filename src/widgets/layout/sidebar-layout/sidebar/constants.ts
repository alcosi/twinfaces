import {
  Activity,
  Asterisk,
  BellElectric,
  BellRing,
  BriefcaseBusiness,
  Eraser,
  Factory,
  FileUp,
  History,
  Inbox,
  Layers,
  Link2,
  ListChecks,
  Megaphone,
  MessageCircle,
  MousePointer2,
  Option,
  Orbit,
  Paperclip,
  Play,
  Server,
  Shapes,
  Shield,
  Sparkles,
  SpellCheck,
  SquareActivity,
  SquareAsterisk,
  SwatchBook,
  Tags,
  TicketCheck,
  TrendingUp,
  User,
  UsersRound,
  Wand,
  Waypoints,
  Workflow,
  Zap,
} from "lucide-react";

import { DatalistIcon } from "@/features/datalist/ui";
import { FactoryBranchIcon } from "@/features/factory-branch/ui";
import { FactoryConditionSetIcon } from "@/features/factory-condition-set/ui";
import { FactoryPipelineStepIcon } from "@/features/factory-pipeline-step/ui";
import { FactoryPipelineIcon } from "@/features/factory-pipeline/ui";
import { PermissionGroupIcon } from "@/features/permission-group/ui";
import { PermissionSchemaIcon } from "@/features/permission-schema/ui";
import { PermissionIcon } from "@/features/permission/ui";
import { TierIcon } from "@/features/tier/ui";
import { FieldIcon } from "@/features/twin-class-field/ui";
import { TwinClassIcon } from "@/features/twin-class/ui";
import { TwinFlowTransitionIcon } from "@/features/twin-flow-transition/ui";
import { TwinFlowIcon } from "@/features/twin-flow/ui";
import { TwinStatusIcon } from "@/features/twin-status/ui";
import { TwinIcon } from "@/features/twin/ui";
import { PlatformArea } from "@/shared/config";

import { Group, GroupKeys } from "./menu";

export const SIDEBAR_GROUPS: Record<GroupKeys, Group> = {
  class: {
    title: "Class",
    items: [
      {
        title: "Classes",
        url: `/${PlatformArea.core}/twinclass`,
        icon: TwinClassIcon,
      },
      {
        title: "Fields",
        url: `/${PlatformArea.core}/fields`,
        icon: FieldIcon,
        children: [
          {
            title: "Rules",
            url: `/${PlatformArea.core}/rules`,
            icon: Shield,
          },
          {
            title: "Field rule conditions",
            url: `/${PlatformArea.core}/rule-conditions`,
            icon: ListChecks,
          },
        ],
      },
      {
        title: "Statuses",
        url: `/${PlatformArea.core}/statuses`,
        icon: TwinStatusIcon,
      },
      {
        title: "Links",
        url: `/${PlatformArea.core}/links`,
        icon: Link2,
      },
      {
        title: "Twin pointers",
        url: `/${PlatformArea.core}/twin-pointers`,
        icon: MousePointer2,
      },
      {
        title: "Dynamic markers",
        url: `/${PlatformArea.core}/dynamic-markers`,
        icon: Tags,
      },
      {
        title: "Space roles",
        url: `/${PlatformArea.core}/space-roles`,
        icon: Orbit,
      },
    ],
  },
  twin: {
    title: "Twin",
    items: [
      {
        title: "Twins",
        url: `/${PlatformArea.core}/twins`,
        icon: TwinIcon,
      },
      {
        title: "Twin Links",
        url: `/${PlatformArea.core}/twin-links`,
        icon: Waypoints,
      },
      {
        title: "Comments",
        url: `/${PlatformArea.core}/comments`,
        icon: MessageCircle,
      },
      {
        title: "Attachments",
        url: `/${PlatformArea.core}/attachments`,
        icon: Paperclip,
      },
      {
        title: "History",
        url: `/${PlatformArea.core}/historyes`,
        icon: History,
      },
    ],
  },
  user: {
    title: "User",
    items: [
      {
        title: "Users",
        url: `/${PlatformArea.core}/users`,
        icon: User,
      },
      {
        title: "Groups",
        url: `/${PlatformArea.core}/user-groups`,
        icon: UsersRound,
      },
    ],
  },
  datalist: {
    title: "Datalist",
    items: [
      {
        title: "Datalists",
        url: `/${PlatformArea.core}/datalists`,
        icon: DatalistIcon,
      },
      {
        title: "Options",
        url: `/${PlatformArea.core}/datalist-options`,
        icon: Option,
      },
      {
        title: "Option projections",
        url: `/${PlatformArea.core}/option-projections`,
        icon: TrendingUp,
      },
      {
        title: "Subsets",
        url: `/${PlatformArea.core}/subsets`,
        icon: Shapes,
      },
    ],
  },
  permission: {
    title: "Permission",
    items: [
      {
        title: "Permissions",
        url: `/${PlatformArea.core}/permissions`,
        icon: PermissionIcon,
      },
      {
        title: "Permission Groups",
        url: `/${PlatformArea.core}/permission-groups`,
        icon: PermissionGroupIcon,
      },
      {
        title: "Schemas",
        url: `/${PlatformArea.core}/permission-schemas`,
        icon: PermissionSchemaIcon,
      },
    ],
  },
  factory: {
    title: "Factory",
    items: [
      {
        title: "Factories",
        url: `/${PlatformArea.core}/factories`,
        icon: Factory,
      },
      {
        title: "Multipliers",
        url: `/${PlatformArea.core}/multipliers`,
        icon: Asterisk,
      },
      {
        title: "Multiplier filters",
        url: `/${PlatformArea.core}/multiplier-filters`,
        icon: SquareAsterisk,
      },
      {
        title: "Pipelines",
        url: `/${PlatformArea.core}/pipelines`,
        icon: FactoryPipelineIcon,
      },
      {
        title: "Pipeline steps",
        url: `/${PlatformArea.core}/pipeline-steps`,
        icon: FactoryPipelineStepIcon,
      },
      {
        title: "Branches",
        url: `/${PlatformArea.core}/branches`,
        icon: FactoryBranchIcon,
      },
      {
        title: "Erasers",
        url: `/${PlatformArea.core}/erasers`,
        icon: Eraser,
      },
      {
        title: "Conditions",
        url: `/${PlatformArea.core}/conditions`,
        icon: Workflow,
      },
      {
        title: "Condition sets",
        url: `/${PlatformArea.core}/condition-sets`,
        icon: FactoryConditionSetIcon,
      },
    ],
  },
  transition: {
    title: "Transition",
    items: [
      {
        title: "Transitions",
        url: `/${PlatformArea.core}/transitions`,
        icon: TwinFlowTransitionIcon,
      },
      {
        title: "Twinflows",
        url: `/${PlatformArea.core}/twinflows`,
        icon: TwinFlowIcon,
      },
      {
        title: "Schemas",
        url: `/${PlatformArea.core}/twinflow-schemas`,
        icon: SquareActivity,
      },
      {
        title: "Twinflow factories",
        url: `/${PlatformArea.core}/twinflow-factories`,
        icon: Activity,
      },
    ],
  },
  businessAccount: {
    title: "Business account",
    items: [
      {
        title: "Business accounts",
        url: `/${PlatformArea.core}/business-accounts`,
        icon: BriefcaseBusiness,
      },
      {
        title: "Tiers",
        url: `/${PlatformArea.core}/tiers`,
        icon: TierIcon,
      },
    ],
  },
  misc: {
    title: "Misc",
    items: [
      {
        title: "Featurers",
        url: `/${PlatformArea.core}/featurers`,
        icon: Play,
      },
      {
        title: "Resources",
        url: `/${PlatformArea.core}/resource-upload`,
        icon: FileUp,
      },
    ],
  },
  projection: {
    title: "Projection",
    items: [
      {
        title: "Projections",
        url: `/${PlatformArea.core}/projections`,
        icon: Layers,
      },
    ],
  },
  notification: {
    title: "Notification",
    items: [
      {
        title: "Recipients",
        url: `/${PlatformArea.core}/recipients`,
        icon: Megaphone,
      },
      {
        title: "Recipient collectors",
        url: `/${PlatformArea.core}/recipient-collectors`,
        icon: Inbox,
      },
      {
        title: "Notifications",
        url: `/${PlatformArea.core}/notifications`,
        icon: BellRing,
      },
    ],
  },
  validator: {
    title: "Validator",
    items: [
      {
        title: "Validator sets",
        url: `/${PlatformArea.core}/validator-sets`,
        icon: TicketCheck,
      },
      {
        title: "Validators",
        url: `/${PlatformArea.core}/validators`,
        icon: SpellCheck,
      },
    ],
  },
  triggers: {
    title: "Triggers",
    items: [
      {
        title: "Twin triggers",
        url: `/${PlatformArea.core}/twin-triggers`,
        icon: Wand,
      },
      {
        title: "Transition triggers",
        url: `/${PlatformArea.core}/transition-triggers`,
        icon: BellElectric,
      },
      {
        title: "Status triggers",
        url: `/${PlatformArea.core}/status-triggers`,
        icon: SwatchBook,
      },
      {
        title: "Factory triggers",
        url: `/${PlatformArea.core}/factory-triggers`,
        icon: Zap,
      },
      {
        title: "Trigger tasks",
        url: `/${PlatformArea.core}/trigger-tasks`,
        icon: Sparkles,
      },
    ],
  },
  system: {
    title: "System",
    items: [
      {
        title: "System info",
        url: `/${PlatformArea.core}/system`,
        icon: Server,
      },
    ],
  },
} as const;
