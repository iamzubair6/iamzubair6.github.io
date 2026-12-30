import { execFileSync } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { existsSync } from "node:fs";

const environment = process.argv[2];
if (environment !== "preview" && environment !== "production")
  throw Error("Select preview or production");
const origin =
  environment === "preview"
    ? "https://studio-review.iamzubair6-github-io.pages.dev"
    : "https://iamzubair6-github-io.pages.dev";
const local = ".portfolio/tools/node_modules/.bin/wrangler";
const cli = existsSync(local) ? local : "wrangler";
const key = randomBytes(32).toString("base64url");
const token = createHash("sha256").update(key).digest("hex");
// The CLI and database only see a digest. The usable code stays on this computer.
const sql = `DELETE FROM studio_codes WHERE expires <= unixepoch()*1000; INSERT INTO studio_codes(token, origin, expires) VALUES ('${token}', '${origin}', (unixepoch()+600)*1000);`;
execFileSync(
  cli,
  [
    "d1",
    "execute",
    "portfolio-cms-" + environment,
    "--remote",
    "--command",
    sql,
    "--yes",
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);
if (process.platform === "darwin") {
  execFileSync("pbcopy", { input: key });
  console.log(
    "One-time code copied. Paste at " + origin + "/admin within 10 minutes.",
  );
} else if (process.stdout.isTTY) console.log(key);
else throw Error("Run this command in a private terminal.");
