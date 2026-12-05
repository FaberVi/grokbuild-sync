import * as vscode from "vscode";

const SECTION = "grokBuildUsage";
const PREVIOUS_SECTION = "grokbuildSync";
const LEGACY_SECTION = "cursorUsage";

function readScopedValue<T>(section: string, key: string): T | undefined {
  const inspected = vscode.workspace.getConfiguration(section).inspect<T>(key);
  return inspected?.workspaceFolderValue ?? inspected?.workspaceValue ?? inspected?.globalValue;
}

/** Reads a Grok Build Usage setting, then a value saved under grokbuildSync or cursorUsage. */
export function readGrokbuildSetting<T>(key: string, fallback: T): T {
  const currentValue = readScopedValue<T>(SECTION, key);
  if (currentValue !== undefined) return currentValue;

  const previousValue = readScopedValue<T>(PREVIOUS_SECTION, key);
  if (previousValue !== undefined) return previousValue;

  const legacyValue = readScopedValue<T>(LEGACY_SECTION, key);
  if (legacyValue !== undefined) return legacyValue;

  return fallback;
}

export function grokbuildSettingChanged(event: vscode.ConfigurationChangeEvent, key: string): boolean {
  return event.affectsConfiguration(`${SECTION}.${key}`)
    || event.affectsConfiguration(`${PREVIOUS_SECTION}.${key}`)
    || event.affectsConfiguration(`${LEGACY_SECTION}.${key}`);
}
