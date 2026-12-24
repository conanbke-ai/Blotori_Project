"use client";

import type { DraftImageStoragePort } from "../lib/application/draft-workspace-port";
import { deleteDraftImage, loadDraftImages, saveDraftImage } from "../lib/infrastructure/draft-workspace-storage";
import DraftImageControlView, { type DraftImageControlProps } from "./DraftImageControlView";
import "./draft-images.css";

const storage: DraftImageStoragePort = { loadDraftImages, saveDraftImage, deleteDraftImage };

export default function DraftImageControl(props: DraftImageControlProps) {
  return <DraftImageControlView {...props} storage={storage} />;
}
