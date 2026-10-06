import { spawnSync } from "node:child_process";
import { delimiter, resolve } from "node:path";

const root = process.cwd();
const nativeRoot = resolve(root, "apex-mind-native");
const python = process.platform === "win32" ? "python" : "python3";
const env = {
  ...process.env,
  PYTHONPATH: [nativeRoot, process.env.PYTHONPATH].filter(Boolean).join(delimiter),
};
const result = spawnSync(
  python,
  ["-m", "unittest", "discover", "-s", "apex-mind-native/tests"],
  { cwd: root, env, stdio: "inherit" },
);
if (result.error) {
  console.error(`Could not start ${python}: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
