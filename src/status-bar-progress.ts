import * as vscode from "vscode";
import * as core from "./status-bar-progress-core";

export function isLightTheme(): boolean {
  const kind = vscode.window.activeColorTheme.kind;
  return kind === vscode.ColorThemeKind.Light || kind === vscode.ColorThemeKind.HighContrastLight;
}

function themedLight(): boolean {
  return isLightTheme();
}

export const escapeHtml = core.escapeHtml;

export function progressBarDataUri(ratio: number, barWidth = 220): string {
  return core.progressBarDataUri(ratio, barWidth, themedLight());
}

export function progressBarMarkdown(ratio: number, barWidth = 220): string {
  return core.progressBarMarkdown(ratio, barWidth, themedLight());
}

export function progressBarHtml(ratio: number, barWidth = 220): string {
  return core.progressBarHtml(ratio, barWidth, themedLight());
}

export function progressBarHtmlInTooltip(ratio: number, barWidth = 220): string {
  return core.progressBarHtmlInTooltip(ratio, barWidth, themedLight());
}

export function segmentedProgressBarDataUri(
  segments: Array<{ ratio: number; opacity: number }>,
  barWidth = 220,
): string {
  return core.segmentedProgressBarDataUri(segments, barWidth, themedLight());
}

export function segmentedProgressBarHtml(
  segments: Array<{ ratio: number; opacity: number }>,
  barWidth = 220,
): string {
  return core.segmentedProgressBarHtml(segments, barWidth, themedLight());
}

export function summaryDividerHtml(height = 52): string {
  return core.summaryDividerHtml(height, themedLight());
}

type ProgressBarRenderer = {
  markdown: (ratio: number) => string;
  html: (ratio: number) => string;
  segmentedHtml?: (segments: Array<{ ratio: number; opacity: number }>) => string;
  divider: () => string;
};

/** Progress bar bundle for the live status bar (theme-aware data-URI images). */
export function statusBarTooltipBarRenderer(barWidth = 150): ProgressBarRenderer {
  return {
    markdown: (ratio) => progressBarMarkdown(ratio, barWidth),
    html: (ratio) => progressBarHtmlInTooltip(ratio, barWidth),
    segmentedHtml: (segments) => segmentedProgressBarHtml(segments, barWidth),
    divider: () => summaryDividerHtml(),
  };
}