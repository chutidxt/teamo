import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const demo = resolve(root, "work/demo");
await mkdir(resolve(demo, "supabase"), { recursive: true });
for (const name of ["migrations", "seed.sql", "fixtures"])
  await cp(resolve(root, "supabase", name), resolve(demo, "supabase", name), {
    recursive: true,
  });
const config = (await readFile(resolve(root, "supabase/config.toml"), "utf8"))
  .replace('project_id = "teamo"', 'project_id = "teamo-example"')
  .replaceAll("4632", "4732")
  .replace(
    'sql_paths = ["./seed.sql"]',
    'sql_paths = ["./seed.sql", "./fixtures/demo-departments.sql"]',
  );
await writeFile(resolve(demo, "supabase/config.toml"), config);
// This command only starts the isolated demo; it never resets or stops another project.
const args = [
  resolve(root, "node_modules/supabase/dist/supabase.js"),
  "start",
  "--workdir",
  demo,
];
const child = spawn(process.execPath, args, {
  cwd: root,
  stdio: ["ignore", "pipe", "pipe"],
  env: process.env,
});
// Supabase's successful start emits admin keys. Display only safe connection URLs.
for (const stream of [child.stdout, child.stderr]) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline);
      buffer = buffer.slice(newline + 1);
      if (/KEY|SECRET|TOKEN|PASSWORD/i.test(line)) {
        try {
          const info = JSON.parse(line);
          if (info.API_URL)
            console.log(
              `Demo API: ${info.API_URL} · Studio: ${info.STUDIO_URL}`,
            );
        } catch {
          console.log("Supabase connection details hidden.");
        }
      } else console.log(line);
    }
  });
}
child.on("exit", (code) => process.exit(code ?? 1));
