import type { BlogDraft, PlatformId } from "../domain/types";

export interface DraftWorkspace {
  id: string;
  draft: BlogDraft;
  platformId: PlatformId;
  updatedAt: string;
}

export interface DraftWorkspacePort {
  createDraftId(): string;
  loadActiveWorkspace(): Promise<DraftWorkspace | null>;
  saveWorkspace(workspace: DraftWorkspace): Promise<void>;
}
