import type { AssetStudioStoragePort, MaterialRecord, StyleProfile } from "../application/asset-studio-storage-port";
import { loadLayoutHistory } from "../domain/layout-history";

const STYLE_KEY = "blotori.style-profiles.v1";
const SELECTED_STYLE_KEY = "blotori.selected-style.v1";
const DB_NAME = "blotori-assets-v1";
const STORE = "materials";

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}
function loadStyles(): StyleProfile[] {
  try { return JSON.parse(browserStorage()?.getItem(STYLE_KEY) || "[]") as StyleProfile[]; } catch { return []; }
}
function saveStyles(styles: StyleProfile[]) { try { browserStorage()?.setItem(STYLE_KEY, JSON.stringify(styles)); } catch { /* storage is optional */ } }
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function listMaterials(): Promise<MaterialRecord[]> {
  const db = await openDb();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as MaterialRecord[]).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    req.onerror = () => reject(req.error);
  });
}
async function putMaterial(record: MaterialRecord) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
async function addPackMaterials(records: MaterialRecord[]) {
  if (!records.length) return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      let enqueueError: unknown;
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(enqueueError ?? tx.error ?? new Error("팩의 참고자료 저장이 중단됐어요."));
      try {
        const store = tx.objectStore(STORE);
        for (const record of records) store.add(record);
      } catch (error) {
        enqueueError = error;
        tx.abort();
      }
    });
  } finally {
    db.close();
  }
}
async function deleteMaterial(id: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function persistImportedStyles(styles: StyleProfile[]) {
  const storage = browserStorage();
  if (!storage) throw new Error("문체를 저장할 브라우저 저장소를 사용할 수 없어요.");
  storage.setItem(STYLE_KEY, JSON.stringify(styles));
}

function loadRememberedStyle() {
  try { return browserStorage()?.getItem(SELECTED_STYLE_KEY) || ""; } catch { return ""; }
}
function rememberStyle(id: string) {
  try {
    const storage = browserStorage();
    if (id) storage?.setItem(SELECTED_STYLE_KEY, id);
    else storage?.removeItem(SELECTED_STYLE_KEY);
  } catch { /* storage is optional */ }
}
function loadRecentLayoutHistory(key: string) {
  return loadLayoutHistory(browserStorage(), key);
}

export const browserAssetStudioStorage: AssetStudioStoragePort = {
  loadStyles,
  saveStyles,
  persistImportedStyles,
  loadRememberedStyle,
  rememberStyle,
  loadRecentLayoutHistory,
  listMaterials,
  putMaterial,
  addPackMaterials,
  deleteMaterial,
};
