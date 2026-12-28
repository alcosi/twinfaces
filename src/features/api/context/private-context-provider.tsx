"use client";

import React from "react";

import { AttachmentApi, createAttachmentApi } from "@/entities/attachment";
import {
  BusinessAccountApi,
  createBusinessAccountApi,
} from "@/entities/business-account";
import { CommentApi, createCommentApi } from "@/entities/comment";
import { DatalistApi, createDatalistApi } from "@/entities/datalist";
import {
  DatalistOptionApi,
  createDatalistOptionApi,
} from "@/entities/datalist-option";
import { DomainApi, createDomainApi } from "@/entities/domain";
import { FactoryApi, createFactoryApi } from "@/entities/factory";
import {
  FactoryBranchApi,
  createFactoryBranchApi,
} from "@/entities/factory-branch";
import {
  FactoryConditionApi,
  createFactoryConditionApi,
} from "@/entities/factory-condition";
import {
  FactoryConditionSetApi,
  createFactoryConditionSetApi,
} from "@/entities/factory-condition-set";
import {
  FactoryEraserApi,
  createFactoryEraserApi,
} from "@/entities/factory-eraser";
import {
  FactoryMultiplierApi,
  createFactoryMultiplierApi,
} from "@/entities/factory-multiplier";
import {
  FactoryMultiplierFilterApi,
  createFactoryMultiplierFilterApi,
} from "@/entities/factory-multiplier-filter";
import {
  FactoryPipelineApi,
  createFactoryPipelineApi,
} from "@/entities/factory-pipeline";
import {
  PipelineStepApi,
  createPipelineStepApi,
} from "@/entities/factory-pipeline-step";
import {
  FactoryTriggerApi,
  createFactoryTriggerApi,
} from "@/entities/factory-trigger";
import { FeaturerApi, createFeaturerApi } from "@/entities/featurer";
import { HistoryApi, createHistoryApi } from "@/entities/history";
import { LinkApi, createLinkApi } from "@/entities/link";
import {
  NotificationApi,
  createNotificationApi,
} from "@/entities/notification";
import {
  OptionProjectionApi,
  createOptionProjectionApi,
} from "@/entities/option-projection";
import { PermissionApi, createPermissionApi } from "@/entities/permission";
import {
  PermissionGroupApi,
  createPermissionGroupApi,
} from "@/entities/permission-group";
import {
  PermissionSchemaApi,
  createPermissionSchemaApi,
} from "@/entities/permission-schema";
import { ProjectionApi, createProjectionApi } from "@/entities/projection";
import { ResourceApi, createResourceApi } from "@/entities/resource";
import {
  PermissionSpaceRoleApi,
  createPermissionSpaceRoleApi,
} from "@/entities/space-role";
import {
  StatusTriggerApi,
  createStatusTriggerApi,
} from "@/entities/status-trigger";
import { SystemApi, createSystemApi } from "@/entities/system";
import { TierApi, createTierApi } from "@/entities/tier";
import {
  TransitionTriggerApi,
  createTransitionTriggerApi,
} from "@/entities/transition-trigger";
import { TriggerTaskApi, createTriggerTaskApi } from "@/entities/trigger-task";
import { TwinApi, createTwinApi } from "@/entities/twin";
import { TwinClassApi, createTwinClassApi } from "@/entities/twin-class";
import {
  TwinClassFieldApi,
  createTwinClassFieldApi,
} from "@/entities/twin-class-field";
import {
  TwinClassFreezeApi,
  createTwinClassFreezeApi,
} from "@/entities/twin-class-freeze";
import {
  TwinClassSchemaApi,
  createTwinClassSchemaApi,
} from "@/entities/twin-class-schema";
import { TwinFlowApi, createTwinFlowApi } from "@/entities/twin-flow";
import {
  TwinFlowTransitionApi,
  createTwinFlowTransitionApi,
} from "@/entities/twin-flow-transition";
import { TwinLinkApi, createTwinLinkApi } from "@/entities/twin-link";
import {
  PermissionTwinRoleApi,
  createPermissionTwinRoleApi,
} from "@/entities/twin-role";
import { TwinStatusApi, createTwinStatusApi } from "@/entities/twin-status";
import { TwinTriggerApi, createTwinTriggerApi } from "@/entities/twin-trigger";
import {
  TwinValidatorApi,
  createTwinValidatorApi,
} from "@/entities/twin-validator";
import {
  TwinFlowSchemaApi,
  createTwinFlowSchemaApi,
} from "@/entities/twinFlowSchema";
import {
  TwinFlowFactoryApi,
  createTwinFlowFactoryApi,
} from "@/entities/twinflow-factory";
import { UserApi, createUserApi } from "@/entities/user";
import { UserGroupApi, createUserGroupApi } from "@/entities/user-group";
import {
  ValidatorSetApi,
  createValidatorSetApi,
} from "@/entities/validator-set";
import { WorklogApi, createWorklogApi } from "@/entities/worklog";
import { ApiSettings, PrivateApiContext, TwinsAPI } from "@/shared/api";
import { LoadingOverlay } from "@/shared/ui";

import { useAuthUser } from "../../auth";

export interface PrivateApiContextProps {
  attachment: AttachmentApi;
  businessAccount: BusinessAccountApi;
  domain: DomainApi;
  twinFlowSchema: TwinFlowSchemaApi;
  twinClassSchema: TwinClassSchemaApi;
  twinClassField: TwinClassFieldApi;
  twinClassFreeze: TwinClassFreezeApi;
  twinClass: TwinClassApi;
  twinStatus: TwinStatusApi;
  twinFlow: TwinFlowApi;
  twinFlowTransition: TwinFlowTransitionApi;
  twinFlowFactory: TwinFlowFactoryApi;
  featurer: FeaturerApi;
  twin: TwinApi;
  permission: PermissionApi;
  permissionGroup: PermissionGroupApi;
  permissionSchema: PermissionSchemaApi;
  user: UserApi;
  userGroup: UserGroupApi;
  datalist: DatalistApi;
  comment: CommentApi;
  twinRole: PermissionTwinRoleApi;
  factory: FactoryApi;
  factoryPipeline: FactoryPipelineApi;
  factoryBranch: FactoryBranchApi;
  factoryCondition: FactoryConditionApi;
  factoryConditionSet: FactoryConditionSetApi;
  factoryMultiplier: FactoryMultiplierApi;
  factoryMultiplierFilter: FactoryMultiplierFilterApi;
  factoryEraser: FactoryEraserApi;
  factoryTrigger: FactoryTriggerApi;
  pipelineStep: PipelineStepApi;
  spaceRole: PermissionSpaceRoleApi;
  datalistOption: DatalistOptionApi;
  link: LinkApi;
  twinLink: TwinLinkApi;
  tier: TierApi;
  projection: ProjectionApi;
  resource: ResourceApi;
  notification: NotificationApi;
  validatorSet: ValidatorSetApi;
  twinValidator: TwinValidatorApi;
  optionProjection: OptionProjectionApi;
  twinTrigger: TwinTriggerApi;
  transitionTrigger: TransitionTriggerApi;
  triggerTask: TriggerTaskApi;
  statusTrigger: StatusTriggerApi;
  system: SystemApi;
  history: HistoryApi;
  worklog: WorklogApi;
}

export function PrivateApiContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authUser } = useAuthUser();

  const settings: ApiSettings = {
    authToken: authUser?.authToken ?? "",
    domain: authUser?.domainId ?? "",
    channel: "WEB",
    client: TwinsAPI,
  };

  const value = settings
    ? {
        attachment: createAttachmentApi(settings),
        businessAccount: createBusinessAccountApi(settings),
        domain: createDomainApi(settings),
        twinFlowSchema: createTwinFlowSchemaApi(settings),
        twinClassSchema: createTwinClassSchemaApi(settings),
        twinClassField: createTwinClassFieldApi(settings),
        twinClass: createTwinClassApi(settings),
        twinStatus: createTwinStatusApi(settings),
        twinFlow: createTwinFlowApi(settings),
        twinFlowTransition: createTwinFlowTransitionApi(settings),
        twinFlowFactory: createTwinFlowFactoryApi(settings),
        twinClassFreeze: createTwinClassFreezeApi(settings),
        featurer: createFeaturerApi(settings),
        twin: createTwinApi(settings),
        permission: createPermissionApi(settings),
        permissionGroup: createPermissionGroupApi(settings),
        permissionSchema: createPermissionSchemaApi(settings),
        user: createUserApi(settings),
        userGroup: createUserGroupApi(settings),
        datalist: createDatalistApi(settings),
        comment: createCommentApi(settings),
        twinRole: createPermissionTwinRoleApi(settings),
        factory: createFactoryApi(settings),
        factoryPipeline: createFactoryPipelineApi(settings),
        factoryBranch: createFactoryBranchApi(settings),
        factoryCondition: createFactoryConditionApi(settings),
        factoryConditionSet: createFactoryConditionSetApi(settings),
        factoryMultiplier: createFactoryMultiplierApi(settings),
        factoryMultiplierFilter: createFactoryMultiplierFilterApi(settings),
        factoryEraser: createFactoryEraserApi(settings),
        factoryTrigger: createFactoryTriggerApi(settings),
        pipelineStep: createPipelineStepApi(settings),
        spaceRole: createPermissionSpaceRoleApi(settings),
        datalistOption: createDatalistOptionApi(settings),
        link: createLinkApi(settings),
        twinLink: createTwinLinkApi(settings),
        tier: createTierApi(settings),
        projection: createProjectionApi(settings),
        resource: createResourceApi(settings),
        notification: createNotificationApi(settings),
        validatorSet: createValidatorSetApi(settings),
        twinValidator: createTwinValidatorApi(settings),
        optionProjection: createOptionProjectionApi(settings),
        twinTrigger: createTwinTriggerApi(settings),
        transitionTrigger: createTransitionTriggerApi(settings),
        triggerTask: createTriggerTaskApi(settings),
        statusTrigger: createStatusTriggerApi(settings),
        system: createSystemApi(settings),
        history: createHistoryApi(settings),
        worklog: createWorklogApi(settings),
      }
    : ({} as PrivateApiContextProps);

  return (
    <PrivateApiContext.Provider value={value}>
      {settings ? children : <LoadingOverlay />}
    </PrivateApiContext.Provider>
  );
}
