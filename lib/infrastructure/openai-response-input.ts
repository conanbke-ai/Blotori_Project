import type { ResponseInput, ResponseInputContent } from "openai/resources/responses/responses";
import type { ReferenceFileInput } from "../domain/types";

export function selectOpenAIReferenceFiles(files: ReferenceFileInput[] | undefined) {
  return (files ?? []).filter((file) => {
    if (!file?.name || !file.dataUrl || !Number.isFinite(file.size)) return false;
    if (file.size <= 0 || file.size > 12 * 1024 * 1024) return false;
    return /^data:[^;]+;base64,/.test(file.dataUrl);
  }).slice(0, 8);
}

export function buildOpenAIResponseInput(prompt: string, files: readonly ReferenceFileInput[]): string | ResponseInput {
  if (!files.length) return prompt;
  const content: ResponseInputContent[] = [
    {
      type: "input_text",
      text: `${prompt}\n\n[사용자 직접 참고자료]\n첨부 파일은 이번 글의 내용과 근거를 보강하기 위한 자료다. 자료에 없는 사실을 있는 것처럼 만들지 말고, 자료의 문장을 길게 복제하지 않는다. 서로 충돌하는 내용이 있으면 과도하게 단정하지 않는다.`,
    },
  ];
  for (const file of files) {
    const base64 = file.dataUrl.slice(file.dataUrl.indexOf(",") + 1);
    content.push({ type: "input_file", filename: file.name, file_data: base64 });
  }
  return [{ role: "user" as const, content }];
}
