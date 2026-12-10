/** Export capabilities describe our serializer, never a guarantee about an external editor. */
export interface PlatformCapabilities {
  richText: "portable-html" | "unsupported";
  defaultCopyMode: "plain" | "rich";
  serializer: "naver" | "portable" | "plain";
  images: "manual-upload";
  externalPaste: "unverified";
  notice: string;
}
