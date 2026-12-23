#!/usr/bin/env node
// Before/after screenshots of the UI for a pull request, with fixed sample data.
//
//   npm run screenshots -- <PR number>   publish and update the PR description
//   npm run screenshots -- --dry-run     only write the images and report
//
// "Before" is the merge base with origin/main, "after" is the committed HEAD.
// Both are built in temporary worktrees, so your checkout stays untouched.
const { execFileSync, spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const { chromium } = require("@playwright/test");

const BRANCH = "pr-screenshots";
const START = "<!-- screenshots:start -->";
const END = "<!-- screenshots:end -->";
const NOW = new Date("2026-03-18T15:00:00Z");
const WIDTHS = [
  { id: "phone", width: 390, height: 844 },
  { id: "desktop", width: 1100, height: 900 },
];
const PAGES = [
  { id: "main", url: "/" },
  { id: "analysis", url: "/analysis" },
];

const print = (line) => process.stdout.write(`${line}\n`);

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  }).trim();
}

const git = (...args) => run("git", args);

// Weekdays of the four months before NOW, plus a finished and a running log
// today. All times are UTC, like the browser.
function sampleLogs() {
  const logs = [];
  const at = (back, minutes) => {
    const day = new Date(NOW);
    day.setUTCDate(day.getUTCDate() - back);
    day.setUTCHours(0, minutes, 0, 0);
    return day.getTime();
  };
  for (let back = 120; back >= 1; back--) {
    const weekday = new Date(at(back, 0)).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const start = 8 * 60 + ((back * 17) % 70) - 20;
    const lunch = start + 210 + ((back * 13) % 50);
    const resume = lunch + 25 + ((back * 7) % 35);
    const end = resume + 200 + ((back * 29) % 130);
    logs.push([at(back, start), at(back, lunch)]);
    logs.push([at(back, resume), at(back, end)]);
  }
  // overlaps a log of the day before, as older data can
  logs.push([at(1, 9 * 60), at(1, 10 * 60)]);
  logs.push([at(0, 8 * 60), at(0, 12 * 60)]);
  logs.push([at(0, 12 * 60 + 30), null]);
  return logs;
}

// Pins "now" in the page. Playwright's fake clock can't be used: its dates
// break the database layer.
function pinDate(now) {
  const RealDate = Date;
  const PinnedDate = new Proxy(RealDate, {
    construct: (target, args) =>
      Reflect.construct(target, args.length ? args : [now]),
    apply: () => new RealDate(now).toString(),
    get: (target, key) =>
      key === "now" ? () => now : Reflect.get(target, key),
  });
  // The database layer recognises dates by their constructor.
  RealDate.prototype.constructor = PinnedDate;
  window.Date = PinnedDate;
}

async function seed(page, baseUrl) {
  await page.goto(baseUrl);
  await page.getByText(/total overtime/i).waitFor();
  await page.evaluate(async (records) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("OvertimerDatabase");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("timeLogs", "readwrite");
      for (const [start, end] of records) {
        const log = { startTime: new Date(start) };
        if (end) log.endTime = new Date(end);
        tx.objectStore("timeLogs").add(log);
      }
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, sampleLogs());
}

async function shoot(baseUrl, outDir, prefix) {
  const browser = await chromium.launch();
  const problems = [];
  try {
    for (const { id, width, height } of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height },
        timezoneId: "UTC",
        locale: "en-US",
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await context.addInitScript(pinDate, NOW.getTime());
      page.on("pageerror", (e) => {
        // The pages are prerendered on the build date, which differs from the
        // pinned date, so React reports a hydration mismatch (#418).
        if (e.message.includes("#418")) return;
        problems.push(`${id}: ${e.message}`);
      });
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        problems.push(`${id} console: ${message.text().slice(0, 160)}`);
      });
      await seed(page, baseUrl);

      for (const view of PAGES) {
        await page.goto(baseUrl + view.url, { waitUntil: "networkidle" });
        await page.getByText(/total overtime/i).waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(2000); // chart animations
        await page.screenshot({
          path: path.join(outDir, `${prefix}-${view.id}-${id}.png`),
          fullPage: true,
          animations: "disabled",
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        if (overflow > 0) {
          problems.push(`${view.id} ${id}: ${overflow}px wider than screen`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return problems;
}

function freePort() {
  return new Promise((resolve) => {
    const server = net.createServer().listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitFor(url, server) {
  for (let attempt = 0; attempt < 300; attempt++) {
    if (server.exitCode !== null) break;
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Server at ${url} did not start`);
}

async function capture(ref, prefix, outDir, modules) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pr-screenshots-"));
  git("worktree", "add", "--detach", "--force", dir, ref);
  let server;
  try {
    fs.symlinkSync(modules, path.join(dir, "node_modules"));
    // Never upload source maps or releases from a screenshot build.
    fs.rmSync(path.join(dir, "sentry.properties"), { force: true });
    const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
    delete env.SENTRY_AUTH_TOKEN;
    const next = path.join(modules, ".bin", "next");
    // Turbopack rejects a symlinked node_modules.
    run(next, ["build", "--webpack"], { cwd: dir, env });
    const port = await freePort();
    server = spawn(next, ["start", "-p", String(port)], {
      cwd: dir,
      env,
      stdio: "ignore",
      detached: true,
    });
    const url = `http://localhost:${port}`;
    await waitFor(url, server);
    return await shoot(url, outDir, prefix);
  } finally {
    if (server && server.exitCode === null) process.kill(-server.pid);
    git("worktree", "remove", "--force", dir);
  }
}

// Adds the images on top of the screenshot branch and returns the commit.
function publish(pr, outDir, files) {
  const index = path.join(outDir, "index");
  const env = { ...process.env, GIT_INDEX_FILE: index };
  const inIndex = (...args) => run("git", args, { env });

  const exists = git("ls-remote", "--heads", "origin", BRANCH) !== "";
  let parent;
  if (exists) {
    git("fetch", "--quiet", "origin", BRANCH);
    parent = git("rev-parse", "FETCH_HEAD");
    inIndex("read-tree", parent);
  }
  for (const file of files) {
    const blob = git("hash-object", "-w", path.join(outDir, file));
    inIndex(
      "update-index",
      "--add",
      "--cacheinfo",
      "100644",
      blob,
      `${pr}/${file}`
    );
  }
  const tree = inIndex("write-tree");
  if (parent && git("rev-parse", `${parent}^{tree}`) === tree) return parent;

  const message = `docs: screenshots for pull request ${pr}`;
  const parents = parent ? ["-p", parent] : [];
  const commit = git("commit-tree", tree, ...parents, "-m", message);
  git("push", "--quiet", "origin", `${commit}:refs/heads/${BRANCH}`);
  return commit;
}

function describe(rows, baseUrl) {
  const image = (file, view) =>
    `<img src="${baseUrl}/${file}" width="${view.width > 600 ? 360 : 220}">`;
  const lines = [START, "## Screenshots", "", "Fixed sample data.", ""];
  const changed = rows.filter((row) => row.changed);
  if (changed.length === 0) {
    lines.push("No visible change.");
  } else {
    lines.push("| View | Before | After |", "|---|---|---|");
    for (const { view, name } of changed) {
      lines.push(
        `| ${name.replace("-", ", ")} | ${image(`before-${name}.png`, view)} | ${image(`after-${name}.png`, view)} |`
      );
    }
    const same = rows.filter((row) => !row.changed).map((row) => row.name);
    if (same.length > 0) lines.push("", `Unchanged: ${same.join(", ")}.`);
  }
  lines.push(END);
  return lines.join("\n");
}

function updateDescription(repo, pr, block, outDir) {
  const api = `repos/${repo}/pulls/${pr}`;
  const body = run("gh", ["api", api, "--jq", '.body // ""']);
  const existing = new RegExp(`${START}[\\s\\S]*${END}`);
  const updated = existing.test(body)
    ? body.replace(existing, () => block)
    : `${body}\n\n${block}`;
  const file = path.join(outDir, "body.md");
  fs.writeFileSync(file, updated);
  run("gh", ["api", "-X", "PATCH", api, "-F", `body=@${file}`]);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const pr = args.find((arg) => /^\d+$/.test(arg));
  if (!pr && !dryRun) {
    throw new Error("Usage: npm run screenshots -- <PR number> | --dry-run");
  }

  process.chdir(git("rev-parse", "--show-toplevel"));
  const modules = fs.realpathSync("node_modules");
  git("fetch", "--quiet", "origin", "main");
  const head = git("rev-parse", "HEAD");
  const base = git("merge-base", "HEAD", "origin/main");
  if (git("status", "--porcelain", "--untracked-files=no") !== "") {
    print("Note: uncommitted changes are not in the screenshots.");
  }

  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "screenshots-"));
  await capture(base, "before", outDir, modules);
  const problems = await capture(head, "after", outDir, modules);

  const rows = PAGES.flatMap((page) =>
    WIDTHS.map((view) => {
      const name = `${page.id}-${view.id}`;
      const read = (prefix) =>
        fs.readFileSync(path.join(outDir, `${prefix}-${name}.png`));
      return { name, view, changed: !read("before").equals(read("after")) };
    })
  );

  print(`Images: ${outDir}`);
  for (const row of rows) {
    print(`${row.name}: ${row.changed ? "changed" : "unchanged"}`);
  }
  print(problems.length ? `Problems:\n${problems.join("\n")}` : "No problems.");

  if (!dryRun) {
    const repo = run("gh", [
      ...["repo", "view", "--json", "nameWithOwner"],
      ...["--jq", ".nameWithOwner"],
    ]);
    const files = rows
      .filter((row) => row.changed)
      .flatMap((row) => [`before-${row.name}.png`, `after-${row.name}.png`]);
    const commit = files.length ? publish(pr, outDir, files) : "";
    const url = `https://raw.githubusercontent.com/${repo}/${commit}/${pr}`;
    updateDescription(repo, pr, describe(rows, url), outDir);
    print(`Updated pull request ${pr}.`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stderr || ""}${error.message}\n`);
  process.exitCode = 1;
});
