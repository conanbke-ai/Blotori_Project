import { createDraftClipboardExport } from "../lib/browser/copy-platform-content";
import { loadDraftImages } from "../lib/infrastructure/draft-workspace-storage";

export const prepareDraftClipboardExport = createDraftClipboardExport({ loadDraftImages });
