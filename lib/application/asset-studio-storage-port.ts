import type { BlogDNAProfile, StyleIntensity } from "../domain/types";

export type StyleSourceType = "preset" | "blog" | "post" | "pasted_text" | "manual";
export type StyleProfile = {
  id: string;
  name: string;
  sourceType: StyleSourceType;
  sourceUrl?: string;
  signature: string;
  blogDNA?: BlogDNAProfile;
  defaultIntensity: StyleIntensity;
  createdAt: string;
  updatedAt: string;
};

export type MaterialRecord = {
  id: string;
  name: string;
  type: string;
  size: number;
  updatedAt: string;
  blob: Blob;
};

export interface AssetStudioStoragePort {
  loadStyles(): StyleProfile[];
  saveStyles(styles: StyleProfile[]): void;
  persistImportedStyles(styles: StyleProfile[]): void;
  loadRememberedStyle(): string;
  rememberStyle(id: string): void;
  loadRecentLayoutHistory(key: string): string[];
  listMaterials(): Promise<MaterialRecord[]>;
  putMaterial(record: MaterialRecord): Promise<void>;
  addPackMaterials(records: MaterialRecord[]): Promise<void>;
  deleteMaterial(id: string): Promise<void>;
}
