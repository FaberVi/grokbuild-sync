import * as vscode from "vscode";
import { configure } from "./cursor-api";
import { resolveConfiguredUsageDuration } from "./duration-options";
import { DashboardPanel, OPEN_DASHBOARD_COMMAND } from "./dashboard-panel";
import { getDashboardLocale } from "./dashboard-locale-state";
import { readGrokbuildSetting, grokbuildSettingChanged } from "./extension-settings";
import { EXTENSION_DISPLAY_NAME } from "./extension-display-name";
import { OPEN_DURATION_SETTING_COMMAND } from "./tooltip";
import { t, tf } from "./i18n";
import {
  cleanupExtensionRefresh,
  getDashboardState,
  handleConversationPreviewChange,
  initExtensionRefresh,
  log,
  refreshOnFocus,
  refreshPricingCatalog,
  refreshStatusBarFromLastData,
  scheduleRefresh,
  showDetails,
  isUsageRefreshBusy,
  updateUsage,
} from "./extension-refresh";

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel(EXTENSION_DISPLAY_NAME);
  const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = OPEN_DASHBOARD_COMMAND;
  statusBarItem.text = `$(loading~spin) ${t(getDashboardLocale(context), "statusBarUsage")}`;
  statusBarItem.show();

  initExtensionRefresh(context, statusBarItem, outputChannel);

  configure({ logger: log });
  log("Extension activating...");

  const showDetailsCmd = vscode.commands.registerCommand("grokBuildUsage.showDetails", showDetails);
  const refreshCmd = vscode.commands.registerCommand("grokBuildUsage.refresh", () => updateUsage({ force: true }));
  const refreshPricingCmd = vscode.commands.registerCommand("grokBuildUsage.refreshPricingCatalog", async () => {
    const locale = getDashboardLocale(context);
    try {
      const result = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: tf(locale, "pricingSyncProgress", { name: EXTENSION_DISPLAY_NAME }),
          cancellable: false,
        },
        () => refreshPricingCatalog(),
      );
      void vscode.window.showInformationMessage(
        tf(locale, "pricingSyncSuccess", { updated: result.updated, added: result.added }),
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      log(`Pricing catalog sync failed: ${message}`);
      void vscode.window.showErrorMessage(tf(locale, "pricingSyncFailed", { error: message }));
    }
  });
  const openDurationSettingCmd = vscode.commands.registerCommand(
    OPEN_DURATION_SETTING_COMMAND,
    () => vscode.commands.executeCommand("workbench.action.openSettings", "grokBuildUsage.usageDuration"),
  );
  const openDashboardCmd = vscode.commands.registerCommand(OPEN_DASHBOARD_COMMAND, () => {
    const alreadyOpen = Boolean(DashboardPanel.currentPanel);
    DashboardPanel.createOrShow(
      context,
      updateUsage,
      getDashboardState,
      refreshStatusBarFromLastData,
      handleConversationPreviewChange,
      isUsageRefreshBusy,
    );
    DashboardPanel.currentPanel?.postState(getDashboardState());
    if (!alreadyOpen) void updateUsage({ scope: "full" });
  });

  const legacyShowDetailsCmd = vscode.commands.registerCommand("cursor-usage.showDetails", showDetails);
  const legacyRefreshCmd = vscode.commands.registerCommand("cursor-usage.refresh", () => updateUsage({ force: true }));
  const legacyRefreshPricingCmd = vscode.commands.registerCommand("cursor-usage.refreshPricingCatalog", () => {
    void vscode.commands.executeCommand("grokBuildUsage.refreshPricingCatalog");
  });
  const legacyOpenDashboardCmd = vscode.commands.registerCommand("cursor-usage.openDashboard", () => {
    void vscode.commands.executeCommand("grokBuildUsage.openDashboard");
  });
  const legacyOpenDurationCmd = vscode.commands.registerCommand("cursor-usage.openDurationSetting", () => {
    void vscode.commands.executeCommand(OPEN_DURATION_SETTING_COMMAND);
  });

  const configListener = vscode.workspace.onDidChangeConfiguration((e) => {
    if (
      grokbuildSettingChanged(e, "minimalMode")
      || grokbuildSettingChanged(e, "usageDuration")
      || grokbuildSettingChanged(e, "modelBreakdownSortBy")
      || grokbuildSettingChanged(e, "modelBreakdownSortOrder")
      || grokbuildSettingChanged(e, "excludeZeroTokenModels")
      || grokbuildSettingChanged(e, "quotaAwareEventDisplay")
    ) {
      refreshStatusBarFromLastData();
      DashboardPanel.currentPanel?.postState(getDashboardState());
    }
    if (grokbuildSettingChanged(e, "usageDuration")) {
      const state = getDashboardState();
      const hasBillingCycle = Boolean(state?.resetsAt);
      const range = resolveConfiguredUsageDuration(
        readGrokbuildSetting("usageDuration", "billingCycle"),
        hasBillingCycle,
      );
      DashboardPanel.currentPanel?.postRangePreference(range);
    }
  });

  const docChangeListener = vscode.workspace.onDidChangeTextDocument((e) => {
    if (e.document.uri.scheme === "file") {
      scheduleRefresh();
    }
  });

  const focusListener = vscode.window.onDidChangeWindowState(refreshOnFocus);

  const themeListener = vscode.window.onDidChangeActiveColorTheme(() => {
    refreshStatusBarFromLastData();
  });

  context.subscriptions.push(
    statusBarItem,
    showDetailsCmd,
    refreshCmd,
    refreshPricingCmd,
    openDurationSettingCmd,
    openDashboardCmd,
    legacyShowDetailsCmd,
    legacyRefreshCmd,
    legacyRefreshPricingCmd,
    legacyOpenDashboardCmd,
    legacyOpenDurationCmd,
    configListener,
    docChangeListener,
    focusListener,
    themeListener,
    outputChannel,
  );

  log("Extension activated, fetching initial usage...");
  void updateUsage({ scope: "summary" });
}

export async function deactivate() {
  // Attende il flush del db worker entro 3s: oltre, l'extension host termina
  // il processo e il worker muore con esso.
  await Promise.race([
    cleanupExtensionRefresh(),
    new Promise((resolve) => setTimeout(resolve, 3_000)),
  ]);
}
