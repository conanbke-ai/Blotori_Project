import { inspectApiRuntimeHealth } from "../application/api-runtime-health";
import { probeOpenAIHealth } from "./openai-health-adapter";

export function resolveApiRuntimeHealth(verify: boolean) {
  return inspectApiRuntimeHealth(verify, process.env, probeOpenAIHealth);
}
