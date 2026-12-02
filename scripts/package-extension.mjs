import { execSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { primaryVsixFilename } from "./vsix-filename.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const variant = process.argv[2] ?? "ovsx";

const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const version = pkg.version;
const primaryVsix = primaryVsixFilename(version);

await mkdir(path.join(root, "build"), { recursive: true });
execSync("bun run build", { cwd: root, stdio: "inherit" });

if (variant === "vsm") {
  const vsmVsix = `grokbuild-sync-auto-${version}.vsix`;
  execSync("bun scripts/prepare-vsm-package.mjs", { cwd: root, stdio: "inherit" });
  execSync(`bun x @vscode/vsce package --out "../${vsmVsix}"`, {
    cwd: path.join(root, "build", "vsm-package"),
    stdio: "inherit",
  });
  console.log(`Packaged (Visual Studio Marketplace only): build/${vsmVsix}`);
  console.log(`  Internal id: grokbuild-sync-auto — run only when publishing to marketplace.visualstudio.com`);
} else {
  execSync("bun scripts/prepare-ovsx-package.mjs", { cwd: root, stdio: "inherit" });
  execSync(`bun x @vscode/vsce package --out "../${primaryVsix}"`, {
    cwd: path.join(root, "build", "ovsx-package"),
    stdio: "inherit",
  });
  console.log(`Packaged: build/${primaryVsix}`);
  console.log(`  Open VSX / local install (internal id: cursor-usage, displayName: ${pkg.displayName})`);
}
