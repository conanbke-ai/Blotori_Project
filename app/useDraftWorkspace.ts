"use client";
import type { DraftWorkspacePort } from "../lib/application/draft-workspace-port";
import type { PlatformId } from "../lib/domain/types";
import { createDraftId, loadActiveWorkspace, saveWorkspace } from "../lib/infrastructure/draft-workspace-storage";
import { useDraftWorkspaceState } from "./useDraftWorkspaceState";

const browserDraftWorkspace: DraftWorkspacePort = { createDraftId, loadActiveWorkspace, saveWorkspace };

export function useDraftWorkspace(platformId: PlatformId | "") {
  return useDraftWorkspaceState(platformId, browserDraftWorkspace);
}
