/// <reference path="../types/bun-test.d.ts" />
import { beforeEach, describe, expect, it } from "bun:test";
import * as vscode from "vscode";
import { readGrokbuildSetting } from "../src/extension-settings";

const store: Record<string, Record<string, unknown>> = {};

beforeEach(() => {
  for (const section of Object.keys(store)) delete store[section];
  vscode.workspace.getConfiguration = ((section: string) => ({
    inspect(key: string) {
      const value = store[section]?.[key];
      if (value === undefined) return {};
      return { globalValue: value };
    },
  })) as typeof vscode.workspace.getConfiguration;
});

describe("readGrokbuildSetting", () => {
  it("reads a value saved only under grokbuildSync", () => {
    store.grokbuildSync = { pollInterval: 30 };
    expect(readGrokbuildSetting("pollInterval", 5)).toBe(30);
  });

  it("prefers grokBuildUsage over grokbuildSync and cursorUsage", () => {
    store.grokBuildUsage = { pollInterval: 10 };
    store.grokbuildSync = { pollInterval: 30 };
    store.cursorUsage = { pollInterval: 60 };
    expect(readGrokbuildSetting("pollInterval", 5)).toBe(10);
  });
});
