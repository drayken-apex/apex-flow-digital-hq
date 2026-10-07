import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("self-hosted Auth export/restore guards pass with mocked PostgreSQL clients", () => {
  const python = process.platform === "win32" ? "python" : "python3";
  execFileSync(python, ["-m", "unittest", "discover", "-s", "apex-mind-native/tests", "-p", "test_self_hosted_auth_rehearsal.py"], {
    cwd: process.cwd(),
    env: {
      PATH: process.env.PATH ?? "",
      PYTHONPATH: process.env.PYTHONPATH ?? "",
    },
    stdio: "inherit",
  });
});
