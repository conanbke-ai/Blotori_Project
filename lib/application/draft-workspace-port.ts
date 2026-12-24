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

/** Local to this browser and origin. Nothing in this module uploads draft or image data. */
export interface DraftImageAsset {
  draftId: string;
  imageId: string;
  /** Keep the original bytes, independently of any preview crop or object URL. */
  blob: Blob;
  name: string;
  updatedAt: string;
}

export interface DraftImageStoragePort {
  loadDraftImages(draftId: string): Promise<DraftImageAsset[]>;
  saveDraftImage(asset: DraftImageAsset): Promise<void>;
  deleteDraftImage(draftId: string, imageId: string): Promise<void>;
}
