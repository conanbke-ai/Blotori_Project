/** Health response for explicitly enabled local mock mode without an API key. */
export function resolveMockRuntimeHealth(input: {
  apiKeyDetected: boolean;
  mockModeEnabled: boolean;
}) {
  if (input.apiKeyDetected || !input.mockModeEnabled) return null;

  return {
    ok: true,
    keyDetected: false,
    mockMode: true,
    model: "local-mock",
    verified: false,
    message: "로컬 모의 생성 모드입니다. 실제 AI 제공자 연결은 사용하지 않습니다.",
  } as const;
}
