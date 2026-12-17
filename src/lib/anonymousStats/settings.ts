/**
 * Anonymous usage statistics, on by default with an off switch: once a day,
 * the instance tells the project's maintainer that it exists, which version
 * it runs and on which processor. Pure (no server API): read by the
 * configuration at startup, the scheduler, the admin route and the form.
 *
 * The whole message is `buildPing`'s keys: instance, version, arch, and seven
 * coarse usage fields. Nothing else is ever added: no exact count, no
 * address, name, email, host name or free text.
 */
import { parseTrackerUrl } from "../analytics/settings";

/** The maintainer's receiving service; `STATS_URL` points elsewhere. */
export const DEFAULT_STATS_URL = "https://stats.leoderoin.fr";

/** Where the ping goes, under the base address. */
export const PING_PATH = "/v1/ping";

/** A slow receiver never holds anything up: past this, the ping is dropped until the next day. */
export const PING_TIMEOUT_MS = 5_000;

/** The first ping after sharing is turned on waits up to this long, at random. */
export const FIRST_PING_JITTER_MS = 30_000;

const DAY_MS = 24 * 3_600_000;

export type StatsArch = "amd64" | "arm64" | "other";

/** How many events the instance holds, only ever as one of these four ranges. */
export type EventsBucket = "0" | "1-5" | "6-20" | "21+";

/** The coarse usage fields: two or four possible values each, never a number or free text. */
export interface UsageSnapshot {
  /** `docker` in the official image (GUESTROLL_DEPLOY=docker), `other` otherwise. */
  deploy: "docker" | "other";
  /** The optional updater container is configured. */
  updater: boolean;
  /** Where photos live. */
  storage: "local" | "s3";
  /** SMTP is configured. */
  mail: boolean;
  /** Single sign-on (OpenID Connect) is on. */
  sso: boolean;
  /** Scheduled backups are on. */
  backups: boolean;
  /** The number of events, archived ones included, as a range. */
  events: EventsBucket;
}

/** What every usage field reads as when its source can't be read: the plainest value. */
export const SAFE_USAGE: UsageSnapshot = { deploy: "other", updater: false, storage: "local", mail: false, sso: false, backups: false, events: "0" };

export interface PingBody extends UsageSnapshot {
  instance: string;
  version: string;
  arch: StatsArch;
}

/** The range a number of events falls in; anything that isn't a positive number is "0". */
export function eventsBucket(n: number): EventsBucket {
  if (!(n >= 1)) return "0";
  if (n <= 5) return "1-5";
  if (n <= 20) return "6-20";
  return "21+";
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** A random UUID v4 in its lowercase form, as `crypto.randomUUID` makes them. */
export const isInstanceId = (value: unknown): value is string => typeof value === "string" && UUID_V4.test(value);

/** Node's name for the processor, in the receiver's words: Docker's `amd64`/`arm64`, `other` for the rest. */
export function statsArch(nodeArch: string): StatsArch {
  if (nodeArch === "x64") return "amd64";
  if (nodeArch === "arm64") return "arm64";
  return "other";
}

/** The exact body sent: these ten keys, in this order, and nothing else. */
export function buildPing(instance: string, version: string, nodeArch: string, usage: UsageSnapshot): PingBody {
  return {
    instance,
    version,
    arch: statsArch(nodeArch),
    deploy: usage.deploy,
    updater: usage.updater,
    storage: usage.storage,
    mail: usage.mail,
    sso: usage.sso,
    backups: usage.backups,
    events: usage.events,
  };
}

/**
 * When the next ping is due after one sent (or attempted) at `now`: a random
 * moment of the next UTC day. One ping per day at most, spread over the day
 * so instances don't all knock at midnight, and never retried the same day.
 */
export function nextPingAfter(now: number, random: number): number {
  const nextDay = Math.floor(now / DAY_MS) * DAY_MS + DAY_MS;
  return nextDay + Math.floor(Math.min(Math.max(random, 0), 0.999_999) * DAY_MS);
}

/** When the first ping is due once sharing is turned on: within `FIRST_PING_JITTER_MS`. */
export const firstPingAt = (now: number, random: number): number => now + Math.floor(Math.min(Math.max(random, 0), 1) * FIRST_PING_JITTER_MS);

/**
 * Whether a ping is due at `now`. A due time more than two days away can't
 * come from `nextPingAfter` (a clock set wrong, a hand-edited value): it is
 * due at once, and the next one is scheduled from there.
 */
export const pingDue = (nextPingAt: number, now: number): boolean => nextPingAt <= now || nextPingAt > now + 2 * DAY_MS;

const TRUE = ["true", "1", "yes", "on"];
const FALSE = ["false", "0", "no", "off"];

/** `true`/`false` (or 1/0, yes/no, on/off), null when blank, undefined when it is anything else. */
export function parseStatsFlag(raw: string | undefined): boolean | null | undefined {
  const text = raw?.trim().toLowerCase();
  if (!text) return null;
  if (TRUE.includes(text)) return true;
  if (FALSE.includes(text)) return false;
  return undefined;
}

/**
 * The receiver's base address, normalized, or null when refused. The same
 * rules as an analytics tracker's address: `https://` only, no credentials,
 * query or fragment, a plain host name and plain path segments.
 */
export function parseStatsUrl(raw: string): string | null {
  const parsed = parseTrackerUrl(raw);
  if ("error" in parsed) return null;
  return parsed.url;
}

export interface StatsEnv {
  /** ANONYMOUS_STATS is set (`false` included): the admin form is read-only. */
  fromEnv: boolean;
  /** What ANONYMOUS_STATS says; false when unset (then the owners decide). */
  enabled: boolean;
  /**
   * Whether sharing is on until an owner decides: only in production
   * (`NODE_ENV=production`, as in the Docker image and `npm start`), so
   * `npm run dev`, tests and scripts send nothing unless told to.
   */
  byDefault: boolean;
  /** The receiver's base address. */
  url: string;
}

/**
 * Anonymous statistics from the environment. An invalid value throws, naming
 * the variable, so the server refuses to start instead of sharing (or not)
 * against what was meant.
 */
export function statsFromEnv(env: Record<string, string | undefined> = process.env): StatsEnv {
  const flag = parseStatsFlag(env.ANONYMOUS_STATS);
  if (flag === undefined) throw new Error(`ANONYMOUS_STATS must be true or false (got "${env.ANONYMOUS_STATS}")`);
  const rawUrl = env.STATS_URL?.trim();
  const url = rawUrl ? parseStatsUrl(rawUrl) : DEFAULT_STATS_URL;
  if (!url) throw new Error(`STATS_URL must be an https:// address without user name, password, query string or fragment (got "${env.STATS_URL}")`);
  return { fromEnv: flag !== null, enabled: flag === true, byDefault: env.NODE_ENV === "production", url };
}
