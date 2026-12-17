import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { messages } from "../../../src/lib/i18n/messages";
import { importPhotos, signInPage, signInPageAt } from "../adminHelpers";
import { startFakeStatsReceiver, type FakeStatsReceiver } from "../fakeStatsReceiver";
import { admin, ADMIN_EMAIL, ADMIN_PASSWORD, client, createEvent, joinAndUpload, signIn } from "../helpers";

const VERSION = (JSON.parse(fs.readFileSync("package.json", "utf8")) as { version: string }).version;
const ARCH = process.arch === "x64" ? "amd64" : process.arch === "arm64" ? "arm64" : "other";
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// Set by playwright.config.ts for the suite's server: nothing listens there.
const NO_STATS_URL = "https://127.0.0.1:9";
// The first scheduler tick runs 5 s after start, then every second here; the first ping waits up to 30 s more.
const PING_TIMEOUT = 60_000;
const STARTUP_LINE = "[stats] anonymous statistics are on (once a day: version, arch, random id, coarse usage) — set ANONYMOUS_STATS=false to turn them off";
const KEYS = ["instance", "version", "arch", "deploy", "updater", "storage", "mail", "sso", "backups", "events"];
const USAGE_KEYS = KEYS.slice(3);

interface Usage {
  deploy: string;
  updater: boolean;
  storage: string;
  mail: boolean;
  sso: boolean;
  backups: boolean;
  events: string;
}

/** What a server started by `spawnServer` reports with nothing optional configured and no event. */
const PLAIN_USAGE: Usage = { deploy: "other", updater: false, storage: "local", mail: false, sso: false, backups: false, events: "0" };
// The sources of the usage fields, cleared so the developer's shell can't change what a spawned server reports.
const PLAIN_USAGE_ENV = { GUESTROLL_DEPLOY: "", UPDATER_URL: "", UPDATER_TOKEN: "", STORAGE_DRIVER: "local", SMTP_HOST: "", OIDC_ISSUER: "", BACKUP_CRON: "" };

/** The exact body for this id and usage, with the keys in the order sent. */
const bodyOf = (instance: string, usage: Usage) =>
  JSON.stringify({ instance, version: VERSION, arch: ARCH, deploy: usage.deploy, updater: usage.updater, storage: usage.storage, mail: usage.mail, sso: usage.sso, backups: usage.backups, events: usage.events });

/** Each usage field is one of its documented values. */
function expectUsageShape(usage: Usage) {
  expect(Object.keys(usage).sort()).toEqual([...USAGE_KEYS].sort());
  expect(["docker", "other"]).toContain(usage.deploy);
  expect(["local", "s3"]).toContain(usage.storage);
  expect(["0", "1-5", "6-20", "21+"]).toContain(usage.events);
  for (const key of ["updater", "mail", "sso", "backups"] as const) expect(typeof usage[key]).toBe("boolean");
}

const LOCALES = ["en", "fr", "it", "es", "de"] as const;
const en = messages.en.admin.anonymousStats;
const fr = messages.fr.admin.anonymousStats;

async function newOrganizer(host: APIRequestContext, baseURL: string) {
  const { password, account } = await (await host.post("/api/admin/accounts", { data: { email: `st${Date.now()}@example.test`, role: "organizer" } })).json();
  return { email: account.email as string, password: password as string, api: await signIn(baseURL, account.email, password) };
}

test.describe("anonymous statistics on the suite's server", () => {
  test("are on by default, for owners only, and strictly checked", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const state = await (await host.get("/api/admin/anonymous-stats")).json();
    expect(state).toEqual({
      source: "default",
      enabled: true,
      instance: state.instance,
      url: `${NO_STATS_URL}/v1/ping`,
      userAgent: `guestroll/${VERSION}`,
      version: VERSION,
      arch: ARCH,
      usage: state.usage,
    });
    expect(state.instance).toMatch(UUID_V4);
    expectUsageShape(state.usage);
    // The suite's server: SMTP set, nothing else optional.
    expect(state.usage).toMatchObject({ deploy: "other", updater: false, storage: "local", mail: true, sso: false, backups: false });

    const { api: organizer } = await newOrganizer(host, baseURL!);
    expect((await organizer.get("/api/admin/anonymous-stats")).status()).toBe(403);
    expect((await organizer.put("/api/admin/anonymous-stats", { data: { enabled: false } })).status()).toBe(403);
    expect((await organizer.post("/api/admin/anonymous-stats/dismiss")).status()).toBe(403);
    const anonymous = await client(baseURL!);
    expect((await anonymous.get("/api/admin/anonymous-stats")).status()).toBe(401);
    expect((await anonymous.put("/api/admin/anonymous-stats", { data: { enabled: false } })).status()).toBe(401);

    for (const data of [{ enabled: "false" }, { enabled: 0 }, { enabled: null }, {}, [false], "false"]) {
      const res = await host.put("/api/admin/anonymous-stats", { data });
      expect(res.status(), JSON.stringify(data)).toBe(400);
    }
    for (const raw of ["{", '{"__proto__":{"enabled":false}}', '{"constructor":{"prototype":{"enabled":false}}}']) {
      expect((await host.put("/api/admin/anonymous-stats", { data: raw, headers: { "Content-Type": "application/json" } })).status(), raw.slice(0, 40)).toBe(400);
    }
    // Past the JSON body cap: refused as too large, not read.
    expect((await host.put("/api/admin/anonymous-stats", { data: "x".repeat(1_000_000), headers: { "Content-Type": "application/json" } })).status()).toBe(413);
    // A cross-site request is refused before anything else.
    const crossSite = await host.put("/api/admin/anonymous-stats", { data: { enabled: false }, headers: { Origin: "https://evil.example" } });
    expect(crossSite.status()).toBe(403);
    expect(await (await host.get("/api/admin/anonymous-stats")).json()).toMatchObject({ source: "default", enabled: true, instance: state.instance });
  });

  for (const locale of LOCALES) {
    test(`the System section reads in ${locale}, on, with the exact request`, async ({ page, baseURL }) => {
      const m = messages[locale].admin.anonymousStats;
      const { instance, usage } = await (await (await admin(baseURL!)).get("/api/admin/anonymous-stats")).json();
      await signInPage(page, baseURL!, { locale });
      await page.goto("/admin/settings/system");
      const section = page.locator("#anonymous-stats");
      await expect(section.getByRole("heading", { name: m.title })).toBeVisible();
      await expect(section.getByText(m.lead)).toBeVisible();
      await expect(section.getByRole("switch", { name: m.share })).toHaveAttribute("aria-checked", "true");
      await expect(section.getByRole("switch", { name: m.share })).toBeEnabled();
      // STATS_URL points elsewhere here: no promise made in the maintainer's name.
      await expect(section.getByText(m.receiverOther)).toBeVisible();
      await expect(section.getByText(m.receiver)).toHaveCount(0);
      await expect(section.getByText(m.standardHeaders)).toBeVisible();
      // The ten keys, in the order sent.
      const preview = section.locator("[data-stats-preview]");
      await expect(preview).toHaveText(`POST ${NO_STATS_URL}/v1/ping\nContent-Type: application/json\nUser-Agent: guestroll/${VERSION}\n\n${bodyOf(instance, usage)}`);
      const shown = JSON.parse((await preview.textContent())!.split("\n\n")[1]) as Record<string, unknown>;
      expect(Object.keys(shown)).toEqual(KEYS);
    });
  }
});

/**
 * A server of its own on E2E_PORT+7, with its output kept. `dir` reuses a
 * data folder (a restart, an upgrade); `stop({ keep: true })` leaves it.
 */
async function spawnServer(env: Record<string, string>, dir = fs.mkdtempSync(path.join(os.tmpdir(), "guestroll-stats-server-"))) {
  const port = Number(process.env.E2E_PORT ?? 3210) + 7;
  await new Promise<void>((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", () => reject(new Error(`port ${port} is taken: set E2E_PORT so that E2E_PORT+7 is free`)));
    probe.listen(port, "127.0.0.1", () => probe.close(() => resolve()));
  });
  const child = spawn(process.execPath, ["scripts/start.mjs"], {
    env: { ...process.env, ...PLAIN_USAGE_ENV, PORT: String(port), HOSTNAME: "127.0.0.1", DATA_DIR: dir, ADMIN_PASSWORD, ADMIN_EMAIL, SECURE_COOKIES: "false", UPDATE_CHECK: "false", DEFAULT_LOCALE: "en", SCHEDULER_INTERVAL_SECONDS: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
    // Its own process group: start.mjs runs the server as a child, and both must go on stop().
    detached: true,
  });
  let stdout = "";
  let stderr = "";
  child.stdout?.on("data", (chunk) => (stdout += chunk));
  child.stderr?.on("data", (chunk) => (stderr += chunk));
  const exited = new Promise<number | null>((resolve) => child.once("exit", resolve));
  const url = `http://127.0.0.1:${port}`;
  const killGroup = (signal: NodeJS.Signals) => {
    try {
      process.kill(-child.pid!, signal);
    } catch {
      /* already gone */
    }
  };
  const stop = async ({ keep = false } = {}) => {
    // A graceful stop can wait on a browser's open connection: past 10 s, the whole group is killed.
    if (child.exitCode === null && child.signalCode === null) killGroup("SIGTERM");
    const late = setTimeout(() => killGroup("SIGKILL"), 10_000);
    await exited;
    clearTimeout(late);
    // The server itself (start.mjs's child) too, should it outlive the wrapper.
    killGroup("SIGKILL");
    if (!keep) fs.rmSync(dir, { recursive: true, force: true });
  };
  const ready = async () => {
    try {
      await expect.poll(() => fetch(`${url}/api/health`).then((r) => r.ok).catch(() => false), { timeout: 30_000 }).toBe(true);
    } catch (error) {
      await stop();
      throw error;
    }
  };
  return { url, dir, exited, stdout: () => stdout, stderr: () => stderr, stop, ready };
}

type Server = Awaited<ReturnType<typeof spawnServer>>;

/** Waits long enough for several scheduler ticks, then checks the receiver still has `count` requests. */
async function expectStill(receiver: FakeStatsReceiver, count: number, ms = 8_000) {
  await new Promise((resolve) => setTimeout(resolve, ms));
  expect(receiver.requests).toHaveLength(count);
}

/** The request the receiver got must be exactly the documented ping, with this id and usage. */
function expectPing(receiver: FakeStatsReceiver, index: number, instance: string, usage: Usage = PLAIN_USAGE) {
  const request = receiver.requests[index];
  expect(request.method).toBe("POST");
  expect(request.path).toBe("/v1/ping");
  expect(request.headers["content-type"]).toBe("application/json");
  expect(request.headers["user-agent"]).toBe(`guestroll/${VERSION}`);
  expect(request.headers.cookie).toBeUndefined();
  expect(request.headers.authorization).toBeUndefined();
  expect(request.headers.referer).toBeUndefined();
  expect(request.headers["x-forwarded-for"]).toBeUndefined();
  expect(request.headers["cache-control"]).toBeUndefined();
  expect(request.body).toBe(bodyOf(instance, usage));
  expect(Object.keys(JSON.parse(request.body))).toEqual(KEYS);
  expect(receiver.valid(request)).toBe(true);
}

const notice = (page: Page) => page.locator("[data-stats-card]");
const dashboardHeading = (page: Page) => page.getByRole("heading", { name: messages.en.admin.dashboard });

test.describe("anonymous statistics sent to a receiver", () => {
  let receiver: FakeStatsReceiver;
  let server: Server | undefined;
  test.beforeAll(async () => {
    receiver = await startFakeStatsReceiver();
  });
  test.afterEach(async () => {
    await server?.stop();
    server = undefined;
    receiver.requests.splice(0);
  });
  test.afterAll(() => receiver.close());

  const state = async (host: APIRequestContext) => (await host.get("/api/admin/anonymous-stats")).json();

  test("a fresh install sends one exact ping without any action, says so at startup, and tells owners once", async ({ page, browser }) => {
    test.setTimeout(180_000);
    server = await spawnServer(receiver.env);
    await server.ready();
    const host = await admin(server.url);
    await expect.poll(() => receiver.requests.length, { timeout: PING_TIMEOUT }).toBe(1);
    const on = await state(host);
    expect(on).toMatchObject({ source: "default", enabled: true, url: `${receiver.origin}/v1/ping` });
    expectPing(receiver, 0, on.instance);
    expect(server.stdout()).toContain(STARTUP_LINE);
    // Once a day: the next ticks send nothing more.
    await expectStill(receiver, 1);

    // An organizer never sees the notice.
    const organizer = await newOrganizer(host, server.url);
    await signInPageAt(page, server.url, { email: organizer.email, password: organizer.password });
    await page.goto(`${server.url}/admin`);
    await expect(dashboardHeading(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    await page.context().clearCookies();

    // The owner does, until answered: what is sent, the details, and the two answers.
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin`);
    await expect(notice(page).getByRole("heading", { name: en.title })).toBeVisible();
    await expect(notice(page).getByText(en.noticeBody)).toBeVisible();
    await expect(notice(page).getByRole("link", { name: en.noticeDetails })).toHaveAttribute("href", "/admin/settings/system#anonymous-stats");
    await expect(notice(page).getByRole("status")).toHaveText("");
    await page.reload();
    await expect(notice(page)).toBeVisible();
    await notice(page).getByRole("button", { name: en.noticeOk, exact: true }).click();
    await expect(notice(page)).toHaveCount(0);
    await expect(page.locator("#admin-footer")).toBeFocused();
    // "OK" leaves sharing on, and the notice gone for good, in any browser.
    expect(await state(host)).toMatchObject({ source: "default", enabled: true, instance: on.instance });
    await page.reload();
    await expect(dashboardHeading(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signInPageAt(otherPage, server.url);
    await otherPage.goto(`${server.url}/admin`);
    await expect(dashboardHeading(otherPage)).toBeVisible();
    await expect(notice(otherPage)).toHaveCount(0);
    await other.close();
  });

  test("\"Désactiver\" turns it off in one click; the off survives a restart; the switch turns it back on with a new id", async ({ page, context }) => {
    test.setTimeout(240_000);
    server = await spawnServer(receiver.env);
    await server.ready();
    let host = await admin(server.url);
    await expect.poll(() => receiver.requests.length, { timeout: PING_TIMEOUT }).toBe(1);
    const first = (await state(host)).instance;

    await context.addCookies([{ name: "gr_locale", value: "fr", url: server.url }]);
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin`);
    await expect(notice(page).getByText(fr.noticeBody)).toBeVisible();
    await expect(notice(page).getByRole("link", { name: fr.noticeDetails })).toBeVisible();
    await notice(page).getByRole("button", { name: fr.noticeTurnOff }).click();
    await expect(notice(page).getByRole("status")).toHaveText(fr.noticeOff);
    await expect(notice(page).getByRole("heading", { name: fr.title })).toBeFocused();
    expect(await state(host)).toMatchObject({ source: "admin", enabled: false, instance: null });
    await expectStill(receiver, 1);

    // A restart (the same data): still off, no ping, no notice, nothing in the log.
    const dir = server.dir;
    await server.stop({ keep: true });
    server = await spawnServer(receiver.env, dir);
    await server.ready();
    host = await admin(server.url);
    expect(await state(host)).toMatchObject({ source: "admin", enabled: false, instance: null });
    await expectStill(receiver, 1);
    expect(server.stdout()).not.toContain("[stats]");
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin`);
    await expect(page.getByRole("heading", { name: messages.fr.admin.dashboard })).toBeVisible();
    await expect(notice(page)).toHaveCount(0);

    // Back on from the System settings: a new id, and its own ping.
    await page.goto(`${server.url}/admin/settings/system`);
    const section = page.locator("#anonymous-stats");
    await expect(section.getByRole("switch", { name: fr.share })).toHaveAttribute("aria-checked", "false");
    await section.getByRole("switch", { name: fr.share }).click();
    await expect(section.getByText(fr.turnedOn)).toBeVisible();
    const again = (await state(host)).instance;
    expect(again).toMatch(UUID_V4);
    expect(again).not.toBe(first);
    await expect(section.locator("[data-stats-preview]")).toContainText(again);
    await expect.poll(() => receiver.requests.length, { timeout: PING_TIMEOUT }).toBe(2);
    expectPing(receiver, 1, again);
    // A double click (or two tabs) saving "on" keeps that one id.
    const answers = await Promise.all([1, 2, 3].map(() => host.put("/api/admin/anonymous-stats", { data: { enabled: true } }).then((r) => r.json())));
    expect(new Set(answers.map((a) => a.instance))).toEqual(new Set([again]));

    // Off from the switch: the id disappears from the preview.
    await section.getByRole("switch", { name: fr.share }).click();
    await expect(section.getByText(fr.turnedOff)).toBeVisible();
    await expect(section.locator("[data-stats-preview]")).not.toContainText(again);
    await expectStill(receiver, 2, 4_000);
  });

  test("an instance that ran without statistics sends after the upgrade, with no owner action", async () => {
    test.setTimeout(180_000);
    // Before: an instance with data, which never sent anything (the variable stands in for the older version).
    server = await spawnServer({ ...receiver.env, ANONYMOUS_STATS: "false" });
    await server.ready();
    await createEvent(await admin(server.url));
    await expectStill(receiver, 0);
    const dir = server.dir;
    await server.stop({ keep: true });

    // After: the same data, default settings.
    server = await spawnServer(receiver.env, dir);
    await server.ready();
    await expect.poll(() => receiver.requests.length, { timeout: PING_TIMEOUT }).toBe(1);
    const on = await state(await admin(server.url));
    expect(on).toMatchObject({ source: "default", enabled: true, usage: { ...PLAIN_USAGE, events: "1-5" } });
    // The event made before the upgrade counts, as a range only.
    expectPing(receiver, 0, on.instance, { ...PLAIN_USAGE, events: "1-5" });
  });

  test("ANONYMOUS_STATS=true: locked on, no notice; the usage fields follow the configuration", async ({ page }) => {
    test.setTimeout(120_000);
    // As in the official image, with scheduled backups.
    server = await spawnServer({ ...receiver.env, ANONYMOUS_STATS: "true", GUESTROLL_DEPLOY: "docker", BACKUP_CRON: "0 3 * * *" });
    await server.ready();
    const host = await admin(server.url);
    await expect.poll(() => receiver.requests.length, { timeout: PING_TIMEOUT }).toBe(1);
    const on = await state(host);
    const usage = { ...PLAIN_USAGE, deploy: "docker", backups: true };
    expect(on).toMatchObject({ source: "env", enabled: true, usage });
    expectPing(receiver, 0, on.instance, usage);

    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin/settings/system`);
    const section = page.locator("#anonymous-stats");
    await expect(section.getByText(en.fromEnv)).toBeVisible();
    await expect(section.getByRole("switch", { name: en.share })).toBeDisabled();
    await expect(section.getByRole("switch", { name: en.share })).toHaveAttribute("aria-checked", "true");
    const res = await host.put("/api/admin/anonymous-stats", { data: { enabled: false } });
    expect(res.status()).toBe(403);
    expect((await res.json()).details).toEqual({ anonymousStats: "env" });
    await page.goto(`${server.url}/admin`);
    await expect(dashboardHeading(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  });

  test("ANONYMOUS_STATS=false: nothing sent, the id deleted, the form read-only and off, no notice", async ({ page }) => {
    test.setTimeout(180_000);
    // First on by default, with an id; then the variable.
    server = await spawnServer(receiver.env);
    await server.ready();
    expect((await state(await admin(server.url))).instance).toMatch(UUID_V4);
    const dir = server.dir;
    await server.stop({ keep: true });
    receiver.requests.splice(0);

    server = await spawnServer({ ...receiver.env, ANONYMOUS_STATS: "false" }, dir);
    await server.ready();
    const host = await admin(server.url);
    expect(await state(host)).toMatchObject({ source: "env", enabled: false, instance: null });
    expect((await host.put("/api/admin/anonymous-stats", { data: { enabled: true } })).status()).toBe(403);
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin/settings/system`);
    const section = page.locator("#anonymous-stats");
    await expect(section.getByText(en.fromEnv)).toBeVisible();
    await expect(section.getByRole("switch", { name: en.share })).toBeDisabled();
    await expect(section.getByRole("switch", { name: en.share })).toHaveAttribute("aria-checked", "false");
    // No "made when turned on": it can't be, from here.
    await expect(section.locator("[data-stats-preview]")).toContainText(en.newIdLocked);
    await expect(section.locator("[data-stats-preview]")).not.toContainText(en.newId);
    await page.goto(`${server.url}/admin`);
    await expect(dashboardHeading(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    await expectStill(receiver, 0);
    expect(server.stdout()).not.toContain("[stats]");
  });

  for (const [env, line] of [
    [{ ANONYMOUS_STATS: "maybe" }, '[config] ANONYMOUS_STATS must be true or false (got "maybe")'],
    [{ STATS_URL: "http://stats.example.com" }, "[config] STATS_URL must be an https:// address"],
  ] as const) {
    test(`an invalid value stops the server at startup: ${Object.keys(env)[0]}`, async () => {
      server = await spawnServer({ ...env });
      expect(await server.exited).toBe(1);
      expect(server.stderr()).toContain(line);
      expect(receiver.requests).toEqual([]);
    });
  }

  test("after a real event, the support card comes first; once this browser answered it, the notice shows", async ({ page, browser }) => {
    test.setTimeout(180_000);
    server = await spawnServer(receiver.env);
    await server.ready();
    const host = await admin(server.url);
    const event = await createEvent(host);
    await importPhotos(host, event.id, 20);
    expect((await host.post(`/api/admin/events/${event.id}/end`)).ok()).toBe(true);

    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin`);
    const supportCard = page.locator("[data-support-card]");
    await expect(supportCard).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
    // "Don't show again" lives in this browser only: from the next page on, the notice takes the place.
    await supportCard.getByRole("button", { name: messages.en.admin.support.never }).click();
    await expect(supportCard).toHaveCount(0);
    await page.reload();
    await expect(notice(page).getByRole("heading", { name: en.title })).toBeVisible();
    await expect(supportCard).toHaveCount(0);
    // "Later" too.
    await page.evaluate(() => localStorage.setItem("guestroll_support", JSON.stringify({ hiddenUntil: Date.now() + 86_400_000, never: false })));
    await page.reload();
    await expect(notice(page)).toBeVisible();

    // Another browser, which never answered the support card: that one, and only one card.
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signInPageAt(otherPage, server.url);
    await otherPage.goto(`${server.url}/admin`);
    await expect(otherPage.locator("[data-support-card]")).toBeVisible();
    await expect(notice(otherPage)).toHaveCount(0);
    await other.close();
  });

  test("photos waiting for approval don't hold the notice back; an event today does", async ({ page }) => {
    test.setTimeout(120_000);
    server = await spawnServer({ ...receiver.env, TZ: "UTC" });
    await server.ready();
    const host = await admin(server.url);
    const event = await createEvent(host, { moderation: "pre" });
    await joinAndUpload(await client(server.url), event.slug, 1);
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin`);
    await expect(page.getByText(messages.en.admin.attention.title, { exact: true })).toBeVisible();
    await expect(notice(page)).toBeVisible();

    await createEvent(host, { eventDate: new Date().toISOString().slice(0, 10) });
    await page.reload();
    await expect(dashboardHeading(page)).toBeVisible();
    await expect(notice(page)).toHaveCount(0);
  });

  test("the maintainer's retention promise shows only for the default receiver", async ({ page }) => {
    test.setTimeout(120_000);
    // Sharing locked off: this server can't send anything, to the real receiver least of all.
    server = await spawnServer({ STATS_URL: "", ANONYMOUS_STATS: "false" });
    await server.ready();
    await signInPageAt(page, server.url);
    await page.goto(`${server.url}/admin/settings/system`);
    const section = page.locator("#anonymous-stats");
    await expect(section.locator("[data-stats-preview]")).toContainText("POST https://stats.leoderoin.fr/v1/ping");
    await expect(section.getByText(en.receiver)).toBeVisible();
    await expect(section.getByText(en.receiverOther)).toHaveCount(0);
  });

  test("never in a public demo, even with ANONYMOUS_STATS=true", async () => {
    test.setTimeout(120_000);
    server = await spawnServer({ ...receiver.env, ANONYMOUS_STATS: "true", DEMO_MODE: "true" });
    await server.ready();
    const host = await admin(server.url);
    expect((await host.get("/api/admin/anonymous-stats")).status()).toBe(403);
    await expectStill(receiver, 0, 40_000);
    expect(server.stdout()).not.toContain("[stats]");
  });
});
