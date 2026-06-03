import { getDeployments } from "../store.js";
import type { ListResult } from "../types.js";

export function handleList(): ListResult {
  return { deployments: getDeployments() };
}
