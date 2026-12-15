import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import pkg from "../../package.json";
import { freshEnv } from "../helpers/env";

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  vi.restoreAllMocks();
});

/** The sources of the usage fields, cleared so the developer's shell can't change them. */
const PLAIN_USAGE_ENV = { GUESTROLL_DEPLOY: "", UPDATER_URL: "", UPDATER_TOKEN: "", STORAGE_DRIVER: "local", SMTP_HOST: "", OIDC_ISSUER: "", BACKUP_CRON: "" };

const DAY = 24 * 3_600_000;
const NOON = Date.UTC(2026, 11, 8, 12);

/** A production-like server with `env` on top. Stats stay off until opted in. */
async function load(env: Record<string, string> = {}) {
  const fresh = await freshEnv({ NODE_ENV: "production", ...PLAIN_USAGE_ENV, ...env });
  cleanup = fresh.cleanup;
  return { ...(await import("@/lib/anonymousStats/server")), settings: await import("@/lib/settings") };
}

/** Same as load, then an owner turns sharing on. */
async function loadOn(env: Record<string, string> = {}, now = NOON) {
  const loaded = await load(env);
  loaded.setStatsSharing(true, now, () => 0);
  return loaded;
}

/** The same data folder, with the modules (and the configuration) loaded again: a restart, or an upgrade. */
async function restart(env: Record<string, string> = {}) {
  const dataDir = process.env.DATA_DIR!;
  vi.resetModules();
  delete (globalThis as Record<string, unknown>).guestrollDb;
  vi.stubEnv("ANONYMOUS_STATS", "");
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATA_DIR", dataDir);
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return { ...(await import("@/lib/anonymousStats/server")), settings: await import("@/lib/settings") };
}
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface Call {
  url: string;
  init: RequestInit;
}

/** A receiver answering `status`, recording every call. */
function receiver(status = 204) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    return new Response(null, { status });
  });
  return { calls, fetcher };
}

const instanceOf = (call: Call) => (JSON.parse(String(call.init.body)) as { instance: string }).instance;

describe("anonymous statistics", () => {
  it("are off by default: a fresh install sends nothing until an owner opts in", async () => {
    const fresh = await load({ STATS_URL: "https://stats.example.test" });
    const { calls, fetcher } = receiver();
    expect(await fresh.maybeSendStats(NOON, fetcher, () => 0)).toBe("off");
    expect(fresh.statsForForm()).toMatchObject({ source: "default", enabled: false, instance: null });
    expect(calls).toEqual([]);

    fresh.setStatsSharing(true, NOON, () => 0.5);
    expect(await fresh.maybeSendStats(NOON, fetcher, () => 0.5)).toBe("waiting");
    const { instance, source, enabled } = fresh.statsForForm();
    expect({ source, enabled }).toEqual({ source: "admin", enabled: true });
    expect(instance).toMatch(UUID_V4);
    expect(await fresh.maybeSendStats(NOON + 14_999, fetcher)).toBe("waiting");
    expect(await fresh.maybeSendStats(NOON + 15_000, fetcher, () => 0.25)).toBe("sent");

    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call.url).toBe("https://stats.example.test/v1/ping");
    expect(call.init.method).toBe("POST");
    expect(call.init.headers).toEqual({ "Content-Type": "application/json", "User-Agent": `guestroll/${pkg.version}` });
    expect(call.init.redirect).toBe("error");
    expect(call.init.cache).toBeUndefined();
    expect(call.init.signal).toBeInstanceOf(AbortSignal);
    const arch = process.arch === "x64" ? "amd64" : process.arch === "arm64" ? "arm64" : "other";
    const usage = { deploy: "other", updater: false, storage: "local", mail: false, sso: false, backups: false, events: "0" };
    expect(call.init.body).toBe(JSON.stringify({ instance, version: pkg.version, arch, ...usage }));
    expect(Object.keys(JSON.parse(String(call.init.body)))).toEqual(["instance", "version", "arch", "deploy", "updater", "storage", "mail", "sso", "backups", "events"]);

    for (const later of [NOON + 60_000, NOON + 3_600_000, Date.UTC(2026, 11, 8, 23, 59)]) expect(await fresh.maybeSendStats(later, fetcher)).toBe("waiting");
    expect(await fresh.maybeSendStats(Date.UTC(2026, 11, 9, 5, 59), fetcher)).toBe("waiting");
    expect(await fresh.maybeSendStats(Date.UTC(2026, 11, 9, 6, 0), fetcher, () => 0.9)).toBe("sent");
    expect(calls.map(instanceOf)).toEqual([instance, instance]);
  });

  it("stay off after an upgrade from a version without them, until an owner opts in", async () => {
    const { settings } = await load();
    settings.writeSetting("app_version", "0.8.0");
    settings.writeSetting("update_latest", JSON.stringify({ version: "0.8.0", checkedAt: NOON }));
    const upgraded = await restart();
    const { calls, fetcher } = receiver();
    expect(upgraded.announceStats(NOON)).toBe(false);
    expect(await upgraded.maybeSendStats(NOON + 30_000, fetcher)).toBe("off");
    expect(calls).toHaveLength(0);
    upgraded.setStatsSharing(true, NOON, () => 0);
    expect(await upgraded.maybeSendStats(NOON + 30_000, fetcher)).toBe("sent");
    expect(calls).toHaveLength(1);
  });

  it("do not log the startup line while off by default; ANONYMOUS_STATS=true does", async () => {
    const { announceStats } = await load();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(announceStats()).toBe(false);
    expect(log).not.toHaveBeenCalled();
    log.mockClear();
    const forced = await restart({ ANONYMOUS_STATS: "true" });
    expect(forced.announceStats()).toBe(true);
    expect(log).toHaveBeenCalledWith("[stats] anonymous statistics are on (once a day: version, arch, random id, coarse usage) — set ANONYMOUS_STATS=false to turn them off");
  });

  it("an owner's off deletes the id, stops, and survives restarts and upgrades", async () => {
    const { maybeSendStats, setStatsSharing, statsForForm, settings } = await loadOn();
    const { calls, fetcher } = receiver();
    await maybeSendStats(NOON, fetcher, () => 0);
    expect(calls).toHaveLength(1);
    const first = statsForForm().instance;

    expect(setStatsSharing(false, NOON + 1)).toBe(true);
    expect(settings.readSetting("anonymous_stats")).toBeUndefined();
    expect(statsForForm()).toMatchObject({ source: "admin", enabled: false, instance: null });
    for (let i = 1; i < 4; i++) expect(await maybeSendStats(NOON + i * DAY, fetcher)).toBe("off");

    for (const version of ["0.8.0", "0.9.0"]) {
      const again = await restart();
      again.settings.writeSetting("app_version", version);
      expect(again.announceStats()).toBe(false);
      expect(again.statsForForm()).toMatchObject({ source: "admin", enabled: false, instance: null });
      expect(await again.maybeSendStats(NOON + 10 * DAY, fetcher)).toBe("off");
    }
    expect(calls).toHaveLength(1);

    const back = await restart();
    back.setStatsSharing(true, NOON + 20 * DAY, () => 0);
    const second = back.statsForForm().instance;
    expect(second).toMatch(UUID_V4);
    expect(second).not.toBe(first);
    expect(back.statsForForm().source).toBe("admin");
    expect(await back.maybeSendStats(NOON + 20 * DAY, fetcher)).toBe("sent");
    expect(calls.map(instanceOf)).toEqual([first, second]);
  });

  it("are off by default in every NODE_ENV, unless ANONYMOUS_STATS=true or an owner opts in", async () => {
    for (const NODE_ENV of ["production", "development", "test"]) {
      const env = await load({ NODE_ENV });
      const { calls, fetcher } = receiver();
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      expect(env.announceStats()).toBe(false);
      expect(log).not.toHaveBeenCalled();
      expect(await env.maybeSendStats(NOON, fetcher, () => 0)).toBe("off");
      expect(env.settings.readSetting("anonymous_stats")).toBeUndefined();
      expect(env.statsForForm()).toMatchObject({ source: "default", enabled: false, instance: null });
      expect(env.statsNoticeAllowed("owner")).toBe(false);
      expect(calls).toEqual([]);
      log.mockRestore();
      cleanup?.();
      cleanup = undefined;
    }
    const forced = await load({ NODE_ENV: "development", ANONYMOUS_STATS: "true" });
    const { calls, fetcher } = receiver();
    expect(await forced.maybeSendStats(NOON, fetcher, () => 0)).toBe("sent");
    expect(calls).toHaveLength(1);
  });

  it("count a stored choice that isn't \"on\" (edited by hand, damaged) as off", async () => {
    const { maybeSendStats, statsForForm, statsNoticeAllowed, settings } = await load();
    const { calls, fetcher } = receiver();
    for (const raw of ["", "ON", "yes", "true", "{}", "off "]) {
      settings.writeSetting("anonymous_stats_choice", raw);
      expect(statsForForm(), JSON.stringify(raw)).toMatchObject({ source: "admin", enabled: false, instance: null });
      expect(settings.readSetting("anonymous_stats")).toBeUndefined();
      expect(statsNoticeAllowed("owner")).toBe(false);
      expect(await maybeSendStats(NOON, fetcher, () => 0)).toBe("off");
    }
    expect(calls).toEqual([]);
  });

  it("keep the id when an owner saves on while already on", async () => {
    const { setStatsSharing, statsForForm } = await loadOn();
    const before = statsForForm().instance;
    setStatsSharing(true);
    expect(statsForForm().instance).toBe(before);
  });

  it("fail silently, at debug level, and don't retry before the next day", async () => {
    const { maybeSendStats } = await loadOn();
    const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await maybeSendStats(NOON, down, () => 0)).toBe("failed");
    for (let i = 1; i <= 30; i++) expect(await maybeSendStats(NOON + i * 60_000, down)).toBe("waiting");
    expect(down).toHaveBeenCalledTimes(1);
    expect(debug).toHaveBeenCalledWith("[stats] ping failed: fetch failed");

    // An unexpected answer is a failure too.
    const { fetcher } = receiver(500);
    expect(await maybeSendStats(NOON + 2 * DAY - 1, fetcher)).toBe("failed");
    expect(debug).toHaveBeenCalledWith("[stats] ping answered 500");
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("give up after 5 seconds on a receiver that doesn't answer", async () => {
    const { maybeSendStats } = await loadOn();
    vi.spyOn(console, "debug").mockImplementation(() => {});
    let timeout = 0;
    const hanging = vi.fn((_url: string, init: RequestInit = {}) => {
      const started = Date.now();
      return new Promise<Response>((_resolve, reject) =>
        init.signal?.addEventListener("abort", () => {
          timeout = Date.now() - started;
          reject(init.signal?.reason);
        }),
      );
    });
    expect(await maybeSendStats(NOON, hanging, () => 0)).toBe("failed");
    expect(timeout).toBeGreaterThanOrEqual(4_900);
    expect(timeout).toBeLessThan(6_500);
  }, 10_000);

  it("replace a state edited by hand with a fresh id, never sending the edited one", async () => {
    const { maybeSendStats, statsForForm, settings } = await loadOn();
    const { calls, fetcher } = receiver();
    for (const raw of ["{not json", JSON.stringify({ instance: "my-hostname", nextPingAt: 0 }), JSON.stringify({ instance: crypto.randomUUID(), nextPingAt: "soon" })]) {
      settings.writeSetting("anonymous_stats", raw);
      const { instance } = statsForForm();
      expect(instance).toMatch(UUID_V4);
      expect(instance).not.toBe("my-hostname");
    }
    await maybeSendStats(Date.now() + DAY, fetcher);
    expect(calls.map(instanceOf).every((id) => UUID_V4.test(id))).toBe(true);
  });

  it("ANONYMOUS_STATS=false never sends, deletes the id and locks the switch, even after an owner turned them on", async () => {
    const first = await loadOn();
    const locked = await restart({ ANONYMOUS_STATS: "false" });
    const { calls, fetcher } = receiver();
    expect(await locked.maybeSendStats(NOON + DAY, fetcher)).toBe("off");
    expect(locked.settings.readSetting("anonymous_stats")).toBeUndefined();
    expect(locked.statsForForm()).toMatchObject({ source: "env", enabled: false, instance: null });
    expect(locked.setStatsSharing(true)).toBe(false);
    expect(calls).toEqual([]);
  });

  it("ANONYMOUS_STATS=true sends even after an owner turned them off, and locks the switch", async () => {
    const first = await load();
    first.setStatsSharing(false);
    const forced = await restart({ ANONYMOUS_STATS: "true" });
    const { calls, fetcher } = receiver();
    expect(forced.statsSource()).toBe("env");
    expect(forced.setStatsSharing(false)).toBe(false);
    expect(await forced.maybeSendStats(Date.now(), fetcher, () => 0)).toBe("sent");
    // Variable removed: the owner's off applies again, and the id goes.
    const after = await restart();
    expect(after.statsForForm()).toMatchObject({ source: "admin", enabled: false, instance: null });
    expect(calls).toHaveLength(1);
  });

  it("never run in a public demo, whatever the environment says", async () => {
    for (const env of [{ DEMO_MODE: "true" }, { DEMO_MODE: "true", ANONYMOUS_STATS: "true" }] as Record<string, string>[]) {
      const { maybeSendStats, setStatsSharing, statsNoticeAllowed, announceStats, settings } = await load(env);
      const { calls, fetcher } = receiver();
      expect(announceStats()).toBe(false);
      expect(setStatsSharing(true)).toBe(false);
      expect(await maybeSendStats(Date.now() + DAY, fetcher, () => 0)).toBe("off");
      expect(settings.readSetting("anonymous_stats")).toBeUndefined();
      expect(statsNoticeAllowed("owner")).toBe(false);
      expect(calls).toEqual([]);
      cleanup?.();
      cleanup = undefined;
    }
  });

  it("tell owners once while sharing is on, until answered", async () => {
    const { dismissStatsNotice, statsNoticeAllowed, settings } = await load();
    // Opt in without going through setStatsSharing (which also answers the notice).
    settings.writeSetting("anonymous_stats_choice", "on");
    expect(statsNoticeAllowed("organizer")).toBe(false);
    expect(statsNoticeAllowed("owner")).toBe(true);
    dismissStatsNotice();
    expect(statsNoticeAllowed("owner")).toBe(false);
    expect(settings.readSetting("anonymous_stats_notice")).toBe("answered:2");
  });

  it("tell owners once more after the body gained its usage fields, even an owner who chose on", async () => {
    const { setStatsSharing, statsNoticeAllowed, settings } = await load();
    // Answered before the usage fields: "answered" only; sharing still off until opted in.
    settings.writeSetting("anonymous_stats_notice", "answered");
    expect(statsNoticeAllowed("owner")).toBe(false);
    settings.writeSetting("anonymous_stats_choice", "on");
    expect(statsNoticeAllowed("owner")).toBe(true);
    expect(statsNoticeAllowed("organizer")).toBe(false);
    setStatsSharing(true);
    expect(statsNoticeAllowed("owner")).toBe(false);
    const restarted = await restart();
    expect(restarted.statsNoticeAllowed("owner")).toBe(false);
  });

  it("don't tell an owner who turned them off, nor when the environment decides", async () => {
    const { setStatsSharing, statsNoticeAllowed, settings } = await load();
    setStatsSharing(false);
    settings.writeSetting("anonymous_stats_notice", "answered");
    expect(statsNoticeAllowed("owner")).toBe(false);
    for (const value of ["true", "false"]) {
      const env = await restart({ ANONYMOUS_STATS: value });
      env.settings.deleteSetting("anonymous_stats_notice");
      expect(env.statsNoticeAllowed("owner")).toBe(false);
      env.settings.writeSetting("anonymous_stats_notice", "answered");
      expect(env.statsNoticeAllowed("owner")).toBe(false);
    }
  });

  it("send the usage fields from the configuration, and the number of events only as a range", async () => {
    const { usageSnapshot, statsForForm, pingBody } = await loadOn({
      GUESTROLL_DEPLOY: "docker",
      UPDATER_URL: "http://updater:9900",
      UPDATER_TOKEN: "a-long-random-updater-token-0123456789",
      STORAGE_DRIVER: "s3",
      S3_ENDPOINT: "https://s3.example.test",
      S3_BUCKET: "photos",
      S3_ACCESS_KEY_ID: "key",
      S3_SECRET_ACCESS_KEY: "secret",
      SMTP_HOST: "smtp.example.test",
      OIDC_ISSUER: "https://sso.example.test",
      OIDC_CLIENT_ID: "guestroll",
      OIDC_CLIENT_SECRET: "secret",
      BACKUP_CRON: "0 3 * * *",
    });
    expect(usageSnapshot()).toEqual({ deploy: "docker", updater: true, storage: "s3", mail: true, sso: true, backups: true, events: "0" });
    const events = await import("@/lib/events");
    events.createEvent({ name: "One" });
    expect(usageSnapshot().events).toBe("1-5");
    for (let i = 0; i < 5; i++) events.createEvent({ name: `More ${i}` });
    expect(usageSnapshot().events).toBe("6-20");
    expect(statsForForm().usage).toEqual(usageSnapshot());
    const body = pingBody("4f1d9a3e-0c2b-4d7a-9e51-8a6b2c3d4e5f");
    expect(JSON.stringify(body)).not.toMatch(/example|photos|secret|guestroll-|"6"/);
  });

  it("only take \"docker\" as the deployment, anything else is \"other\"", async () => {
    for (const value of ["Docker", "podman", "1"]) {
      const { usageSnapshot } = cleanup ? await restart({ GUESTROLL_DEPLOY: value }) : await load({ GUESTROLL_DEPLOY: value });
      expect(usageSnapshot().deploy).toBe("other");
    }
  });

  it("send a field's plainest value, with one debug line, when its source fails, and still ping", async () => {
    const { maybeSendStats, usageSnapshot } = await loadOn();
    const { getDb } = await import("@/lib/db/client");
    getDb().run(sql`ALTER TABLE events RENAME TO events_away`);
    const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
    expect(usageSnapshot()).toEqual({ deploy: "other", updater: false, storage: "local", mail: false, sso: false, backups: false, events: "0" });
    expect(debug).toHaveBeenCalledTimes(1);
    expect(String(debug.mock.calls[0][0])).toMatch(/^\[stats\] events unreadable: /);
    const { calls, fetcher } = receiver();
    expect(await maybeSendStats(NOON, fetcher, () => 0)).toBe("sent");
    expect(JSON.parse(String(calls[0].init.body)).events).toBe("0");
  });
});
