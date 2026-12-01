import * as vscode from "vscode";

const SECTION = "grokbuildSync";
const LEGACY_SECTION = "cursorUsage";

/** Reads a GrokBuild-Sync setting, falling back to a value saved under the old cursorUsage id. */
export function readGrokbuildSetting<T>(key: string, fallback: T): T {
  const current = vscode.workspace.getConfiguration(SECTION).inspect<T>(key);
  const currentValue = current?.workspaceFolderValue ?? current?.workspaceValue ?? current?.globalValue;
  if (currentValue !== undefined) return currentValue;

  const legacy = vscode.workspace.getConfiguration(LEGACY_SECTION).inspect<T>(key);
  const legacyValue = legacy?.workspaceFolderValue ?? legacy?.workspaceValue ?? legacy?.globalValue;
  if (legacyValue !== undefined) return legacyValue;

  return fallback;
}

export function grokbuildSettingChanged(event: vscode.ConfigurationChangeEvent, key: string): boolean {
  return event.affectsConfiguration(`${SECTION}.${key}`) || event.affectsConfiguration(`${LEGACY_SECTION}.${key}`);
}
