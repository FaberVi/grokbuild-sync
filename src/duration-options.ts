import type { UsageDuration } from "./model-breakdown";
import * as vscode from "vscode";

export {
  isUsageDuration,
  normalizeUsageDuration,
  resolveConfiguredUsageDuration,
} from "./usage-duration-resolve";

import { normalizeUsageDuration } from "./usage-duration-resolve";

export async function syncUsageDurationToSettings(
  range: UsageDuration,
  hasBillingCycle: boolean,
): Promise<void> {
  const normalized = normalizeUsageDuration(range, hasBillingCycle);
  await vscode.workspace
    .getConfiguration("grokBuildUsage")
    .update("usageDuration", normalized, vscode.ConfigurationTarget.Global);
}
