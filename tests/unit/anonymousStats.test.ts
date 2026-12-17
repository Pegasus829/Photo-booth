import { describe, expect, it } from "vitest";
import {
  buildPing,
  DEFAULT_STATS_URL,
  eventsBucket,
  FIRST_PING_JITTER_MS,
  firstPingAt,
  isInstanceId,
  nextPingAfter,
  parseStatsFlag,
  parseStatsUrl,
  pingDue,
  SAFE_USAGE,
  statsArch,
  statsFromEnv,
  type UsageSnapshot,
} from "@/lib/anonymousStats/settings";

const DAY = 24 * 3_600_000;
const ID = "4f1d9a3e-0c2b-4d7a-9e51-8a6b2c3d4e5f";

const USAGE: UsageSnapshot = { deploy: "docker", updater: false, storage: "local", mail: true, sso: false, backups: true, events: "1-5" };
const KEYS = ["instance", "version", "arch", "deploy", "updater", "storage", "mail", "sso", "backups", "events"];

describe("the ping", () => {
  it("holds exactly instance, version, arch and the seven usage fields, in that order", () => {
    const body = buildPing(ID, "0.10.0", "x64", USAGE);
    expect(Object.keys(body)).toEqual(KEYS);
    expect(JSON.stringify(body)).toBe(
      `{"instance":"${ID}","version":"0.10.0","arch":"amd64","deploy":"docker","updater":false,"storage":"local","mail":true,"sso":false,"backups":true,"events":"1-5"}`,
    );
  });

  it("keeps the same order and nothing more, whatever order or extra keys the usage comes with", () => {
    const shuffled = { events: "21+", backups: false, sso: true, mail: false, storage: "s3", updater: true, deploy: "other", count: 42, host: "example.org" } as unknown as UsageSnapshot;
    const body = buildPing(ID, "0.10.0", "arm64", shuffled);
    expect(Object.keys(body)).toEqual(KEYS);
    expect(body).toEqual({ instance: ID, version: "0.10.0", arch: "arm64", deploy: "other", updater: true, storage: "s3", mail: false, sso: true, backups: false, events: "21+" });
  });

  it("stays small, low-entropy and free of numbers: booleans and short enumerations only", () => {
    const body = buildPing(ID, "0.10.0", "x64", USAGE);
    expect(JSON.stringify(body).length).toBeLessThan(300);
    for (const key of ["updater", "mail", "sso", "backups"] as const) expect(typeof body[key]).toBe("boolean");
    for (const key of ["deploy", "storage", "events"] as const) expect(typeof body[key]).toBe("string");
  });

  it("falls back to the plainest value of each field", () => {
    expect(SAFE_USAGE).toEqual({ deploy: "other", updater: false, storage: "local", mail: false, sso: false, backups: false, events: "0" });
  });

  it.each([
    [0, "0"],
    [1, "1-5"],
    [5, "1-5"],
    [6, "6-20"],
    [20, "6-20"],
    [21, "21+"],
    [10_000, "21+"],
    [-1, "0"],
    [Number.NaN, "0"],
    [Number.POSITIVE_INFINITY, "21+"],
    [Number.NEGATIVE_INFINITY, "0"],
  ])("buckets %d events as %j", (n, bucket) => {
    expect(eventsBucket(n)).toBe(bucket);
  });

  it.each([
    ["x64", "amd64"],
    ["arm64", "arm64"],
    ["arm", "other"],
    ["ia32", "other"],
    ["riscv64", "other"],
    ["s390x", "other"],
    ["", "other"],
  ])("maps Node's %j to %j", (nodeArch, arch) => {
    expect(statsArch(nodeArch)).toBe(arch);
  });

  it("only takes random v4 ids", () => {
    expect(isInstanceId(crypto.randomUUID())).toBe(true);
    expect(isInstanceId(ID)).toBe(true);
    expect(isInstanceId(ID.toUpperCase())).toBe(false);
    expect(isInstanceId("4f1d9a3e-0c2b-1d7a-9e51-8a6b2c3d4e5f")).toBe(false); // v1
    expect(isInstanceId(`${ID} `)).toBe(false);
    expect(isInstanceId(42)).toBe(false);
  });
});

describe("once a day, with jitter", () => {
  const noon = Date.UTC(2026, 11, 8, 12, 0, 0);
  const nextMidnight = Date.UTC(2026, 11, 9);

  it("schedules the next ping at a random moment of the next UTC day", () => {
    expect(nextPingAfter(noon, 0)).toBe(nextMidnight);
    expect(nextPingAfter(noon, 0.5)).toBe(nextMidnight + DAY / 2);
    expect(nextPingAfter(noon, 1)).toBeLessThan(nextMidnight + DAY);
    // Out-of-range randomness stays within the day.
    expect(nextPingAfter(noon, -3)).toBe(nextMidnight);
    expect(nextPingAfter(noon, 7)).toBeLessThan(nextMidnight + DAY);
    // Just before midnight: the next day still, never the same day again.
    expect(nextPingAfter(nextMidnight - 1, 0)).toBe(nextMidnight);
    expect(nextPingAfter(nextMidnight, 0)).toBe(nextMidnight + DAY);
  });

  it("never sends twice the same UTC day", () => {
    for (let i = 0; i < 1000; i++) {
      const now = noon + Math.floor(Math.random() * DAY);
      const next = nextPingAfter(now, Math.random());
      expect(Math.floor(next / DAY)).toBe(Math.floor(now / DAY) + 1);
    }
  });

  it("spreads the first ping over a few seconds after turning on", () => {
    expect(firstPingAt(noon, 0)).toBe(noon);
    expect(firstPingAt(noon, 0.5)).toBe(noon + FIRST_PING_JITTER_MS / 2);
    expect(firstPingAt(noon, 2)).toBe(noon + FIRST_PING_JITTER_MS);
  });

  it("is due once the time has come, and at once after a clock set far ahead", () => {
    expect(pingDue(noon, noon)).toBe(true);
    expect(pingDue(noon + 1, noon)).toBe(false);
    expect(pingDue(noon + DAY, noon)).toBe(false);
    expect(pingDue(noon + 2 * DAY, noon)).toBe(false);
    expect(pingDue(noon + 2 * DAY + 1, noon)).toBe(true);
  });
});

describe("environment", () => {
  it("leaves it to the owners, with the maintainer's receiver", () => {
    expect(statsFromEnv({})).toEqual({ fromEnv: false, enabled: false, byDefault: false, url: DEFAULT_STATS_URL });
    expect(statsFromEnv({ ANONYMOUS_STATS: "  " })).toEqual({ fromEnv: false, enabled: false, byDefault: false, url: DEFAULT_STATS_URL });
  });

  it("is on by default in production only: not in development, tests or scripts", () => {
    expect(statsFromEnv({ NODE_ENV: "production" }).byDefault).toBe(true);
    for (const NODE_ENV of ["development", "test", "", undefined]) expect(statsFromEnv({ NODE_ENV }).byDefault).toBe(false);
  });

  it.each([
    ["true", true],
    [" TRUE ", true],
    ["1", true],
    ["yes", true],
    ["on", true],
    ["false", false],
    ["False", false],
    ["0", false],
    ["no", false],
    ["off", false],
  ])("reads ANONYMOUS_STATS=%j as %j, and locks the form", (raw, enabled) => {
    expect(statsFromEnv({ ANONYMOUS_STATS: raw })).toMatchObject({ fromEnv: true, enabled });
  });

  it.each(["ture", "maybe", "2", "enabled", "y", "true,false", "-1"])("refuses ANONYMOUS_STATS=%j", (raw) => {
    expect(() => statsFromEnv({ ANONYMOUS_STATS: raw })).toThrow(`ANONYMOUS_STATS must be true or false (got "${raw}")`);
    expect(parseStatsFlag(raw)).toBeUndefined();
  });

  it("takes another https receiver from STATS_URL", () => {
    expect(statsFromEnv({ STATS_URL: "https://stats.example.org/" }).url).toBe("https://stats.example.org");
    expect(statsFromEnv({ STATS_URL: " HTTPS://Stats.Example.ORG:8443/guestroll// " }).url).toBe("https://stats.example.org:8443/guestroll");
    expect(statsFromEnv({ STATS_URL: "https://[2001:db8::1]" }).url).toBe("https://[2001:db8::1]");
  });

  it.each([
    "http://stats.example.org",
    "ftp://stats.example.org",
    "stats.example.org",
    "//stats.example.org",
    "https://user:pass@stats.example.org",
    "https://stats.example.org@evil.example",
    "https://stats.example.org/?a=1",
    "https://stats.example.org/#x",
    "https://stats.example.org/a b",
    "https://stats.example.org/%2e%2e/x",
    "https://stats.example.org:0",
    "https://st*ts.example.org",
    "https://stats.example.org;report-uri",
    "javascript:alert(1)",
  ])("refuses STATS_URL=%j, even with sharing off", (raw) => {
    expect(parseStatsUrl(raw)).toBeNull();
    expect(() => statsFromEnv({ STATS_URL: raw })).toThrow(/^STATS_URL must be an https:\/\/ address/);
    expect(() => statsFromEnv({ STATS_URL: raw, ANONYMOUS_STATS: "false" })).toThrow(/^STATS_URL must be an https:\/\/ address/);
  });
});
