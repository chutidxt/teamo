import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { dirname } from "node:path";
const require = createRequire(import.meta.url);
let portable = false;
if (process.platform === "win32" && process.arch === "x64") {
  try {
    require("@next/swc-win32-x64-msvc");
  } catch {
    portable = true;
  }
}
const command = process.argv[2] ?? "dev";
const args = [
  require.resolve("next/dist/bin/next"),
  command,
  ...(portable && command !== "start" ? ["--webpack"] : []),
  ...process.argv.slice(3),
];
const env = portable
  ? {
      ...process.env,
      NEXT_TEST_WASM: "1",
      NEXT_TEST_WASM_DIR: dirname(require.resolve("@next/swc-wasm-nodejs")),
    }
  : process.env;
if (portable)
  console.log("Using the WebAssembly compiler for this Windows environment.");
const child = spawn(process.execPath, args, { stdio: "inherit", env });
child.on("exit", (code) => process.exit(code ?? 1));
