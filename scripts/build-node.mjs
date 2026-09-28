import { spawnSync } from "node:child_process";
const result = spawnSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
  stdio: "inherit", env: { ...process.env, NITRO_PRESET: "node_server" },
});
if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
