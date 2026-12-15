import "server-only";
import { randomUUID } from "node:crypto";
import { count } from "drizzle-orm";
import { oidcEnabled } from "@/lib/auth/oidc";
import { getSchedule } from "@/lib/backupSchedule";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { events } from "@/lib/db/schema";
import { mailEnabled } from "@/lib/mail/settings";
import { deleteSetting, readSetting, writeSetting } from "@/lib/settings";
import { updaterConfigured } from "@/lib/updater";
import pkg from "../../../package.json";
import { buildPing, eventsBucket, firstPingAt, isInstanceId, nextPingAfter, PING_PATH, PING_TIMEOUT_MS, pingDue, SAFE_USAGE, statsArch, type PingBody, type UsageSnapshot } from "./settings";

/**
 * The instance's side of the anonymous statistics: on by default, with an
 * off switch. Three things are stored:
 *
 * - `anonymous_stats`: the random id and when the next ping is due, while
 *   sharing is on. Turning it off deletes it; on again makes a new id.
 * - `anonymous_stats_choice`: what an owner chose in the form or the notice,
 *   `on` or `off`. Absent means "never decided", the only case the default
 *   (on) applies to: an owner's "off" outlives restarts and upgrades.
 * - `anonymous_stats_notice`: the dashboard's one-time notice was answered,
 *   `answered:2` since the body gained its usage fields (an older `answered`
 *   shows the notice once more).
 *
 * ANONYMOUS_STATS wins over all of it; a public demo never sends anything.
 */

const KEY = "anonymous_stats";
const CHOICE_KEY = "anonymous_stats_choice";
const NOTICE_KEY = "anonymous_stats_notice";
/** The notice's answer for the body as it is now; any other stored value shows it again. */
const NOTICE_ANSWERED = "answered:2";

interface StatsState {
  instance: string;
  nextPingAt: number;
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/** The stored state, checked: anything malformed (edited by hand) reads as none. */
function storedState(): StatsState | null {
  const raw = readSetting(KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StatsState> | null;
    if (!value || !isInstanceId(value.instance) || typeof value.nextPingAt !== "number" || !Number.isFinite(value.nextPingAt)) return null;
    return { instance: value.instance, nextPingAt: value.nextPingAt };
  } catch {
    return null;
  }
}

const writeState = (state: StatsState) => writeSetting(KEY, JSON.stringify(state));

/** A new state with a fresh random id: never derived from the host, an address or a secret. */
function createState(now: number, random: () => number): StatsState {
  const state: StatsState = { instance: randomUUID(), nextPingAt: firstPingAt(now, random()) };
  writeState(state);
  return state;
}

/**
 * What an owner chose, or null when no owner ever did. A stored value that
 * isn't "on" (edited by hand, damaged) counts as off: when in doubt, nothing
 * is sent.
 */
function ownerChoice(): "on" | "off" | null {
  const value = readSetting(CHOICE_KEY);
  if (value == null) return null;
  return value === "on" ? "on" : "off";
}

/**
 * Where the current setting comes from: `env` when ANONYMOUS_STATS is set
 * (the form is read-only), `admin` once an owner chose, `default` otherwise.
 */
export function statsSource(): "env" | "admin" | "default" {
  if (config.anonymousStats.fromEnv) return "env";
  return ownerChoice() ? "admin" : "default";
}

/**
 * Whether sharing is on, before any state is made: the environment, else the
 * owner's choice, else the default (off until an owner opts in).
 */
function sharingWanted(): boolean {
  if (config.demo.enabled) return false;
  if (config.anonymousStats.fromEnv) return config.anonymousStats.enabled;
  const choice = ownerChoice();
  return choice === null ? config.anonymousStats.byDefault : choice === "on";
}

/**
 * Brings the stored state in line with the setting and returns the one in
 * force (null: nothing is sent). On: the id is made when there is none,
 * with the first ping a few seconds later. Off: the id is deleted. A
 * malformed state is deleted. Never anything in a public demo.
 */
export function reconcileStats(now = Date.now(), random: () => number = Math.random): StatsState | null {
  if (config.demo.enabled) return null;
  const raw = readSetting(KEY);
  const state = storedState();
  if (raw && !state) deleteSetting(KEY);
  if (!sharingWanted()) {
    if (state) deleteSetting(KEY);
    return null;
  }
  return state ?? createState(now, random);
}

/**
 * An owner's choice, in the form or the dashboard's notice. Stored for good,
 * so an upgrade never turns an "off" back on. Turning on keeps the id when it
 * is already on, and makes a new one otherwise; turning off deletes it. The
 * notice is answered either way. Refused (false) while the environment
 * decides, and in a demo.
 */
export function setStatsSharing(enabled: boolean, now = Date.now(), random: () => number = Math.random): boolean {
  if (config.demo.enabled || config.anonymousStats.fromEnv) return false;
  writeSetting(CHOICE_KEY, enabled ? "on" : "off");
  writeSetting(NOTICE_KEY, NOTICE_ANSWERED);
  reconcileStats(now, random);
  return true;
}

/** One usage field's value, or its safe value (and one debug line) when its source fails. */
function read<K extends keyof UsageSnapshot>(field: K, source: () => UsageSnapshot[K]): UsageSnapshot[K] {
  try {
    return source();
  } catch (error) {
    console.debug(`[stats] ${field} unreadable: ${(error as Error).message}`);
    return SAFE_USAGE[field];
  }
}

/**
 * The seven coarse usage fields, read from what is already in memory or one
 * count query. Never throws: a source that fails gives the field's safe value.
 */
export function usageSnapshot(): UsageSnapshot {
  return {
    deploy: read("deploy", () => (process.env.GUESTROLL_DEPLOY === "docker" ? "docker" : "other")),
    updater: read("updater", () => updaterConfigured()),
    storage: read("storage", () => (config.storage.driver === "s3" ? "s3" : "local")),
    mail: read("mail", () => mailEnabled()),
    sso: read("sso", () => oidcEnabled()),
    backups: read("backups", () => getSchedule().enabled),
    events: read("events", () => eventsBucket(getDb().select({ n: count() }).from(events).get()?.n ?? 0)),
  };
}

/** The exact body this instance sends (or would send, with `instance` once one is made). */
export const pingBody = (instance: string): PingBody => buildPing(instance, pkg.version, process.arch, usageSnapshot());

/** The receiver's full address. */
export const pingUrl = (): string => `${config.anonymousStats.url}${PING_PATH}`;

/** The only header set besides the content type: no default user agent naming the runtime. */
export const pingUserAgent = (): string => `guestroll/${pkg.version}`;

/**
 * Sends one ping. Any failure (no network, a timeout, an unexpected answer)
 * writes one debug line and is otherwise ignored: the next attempt is the
 * next day's. Redirects aren't followed, so the body never goes anywhere but
 * STATS_URL.
 */
async function sendPing(instance: string, fetcher: Fetcher): Promise<boolean> {
  try {
    const res = await fetcher(pingUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": pingUserAgent() },
      body: JSON.stringify(pingBody(instance)),
      redirect: "error",
      signal: AbortSignal.timeout(PING_TIMEOUT_MS),
    });
    await res.body?.cancel().catch(() => {});
    if (res.status !== 204) console.debug(`[stats] ping answered ${res.status}`);
    return res.status === 204;
  } catch (error) {
    console.debug(`[stats] ping failed: ${(error as Error).message}`);
    return false;
  }
}

/**
 * Called by the scheduler on every tick: sends a ping when sharing is on and
 * one is due. The next due time is stored before sending, so a slow receiver,
 * a second tick or a restart can't send twice, and a failure is not retried
 * before the next day. Never throws.
 */
export async function maybeSendStats(now = Date.now(), fetcher: Fetcher = fetch, random: () => number = Math.random): Promise<"off" | "waiting" | "sent" | "failed"> {
  let state: StatsState | null;
  try {
    state = reconcileStats(now, random);
    if (!state) return "off";
    if (!pingDue(state.nextPingAt, now)) return "waiting";
    writeState({ ...state, nextPingAt: nextPingAfter(now, random()) });
  } catch (error) {
    console.debug(`[stats] state unreadable: ${(error as Error).message}`);
    return "failed";
  }
  return (await sendPing(state.instance, fetcher)) ? "sent" : "failed";
}

/**
 * At startup: makes the id when sharing is on (so the first ping follows
 * shortly) and says so in the log, with how to turn it off.
 */
export function announceStats(now = Date.now()): boolean {
  const on = reconcileStats(now) !== null;
  if (on) console.log("[stats] anonymous statistics are on (once a day: version, arch, random id, coarse usage) — set ANONYMOUS_STATS=false to turn them off");
  return on;
}

/** What the System settings show: the setting, where it comes from, and the exact request. */
export function statsForForm() {
  const state = reconcileStats();
  return {
    source: statsSource(),
    enabled: state !== null,
    instance: state?.instance ?? null,
    url: pingUrl(),
    userAgent: pingUserAgent(),
    version: pkg.version,
    arch: statsArch(process.arch),
    usage: usageSnapshot(),
  };
}

export type StatsFormState = ReturnType<typeof statsForForm>;

/** "OK" on the dashboard's notice: it doesn't show again while the body stays the same. */
export const dismissStatsNotice = (): void => writeSetting(NOTICE_KEY, NOTICE_ANSWERED);

/**
 * Whether the dashboard shows the notice that statistics are sent: to an
 * owner, while sharing is on (by default or by an owner's choice, since what
 * is sent changed after some owners chose; ANONYMOUS_STATS is the operator's
 * own decision), until answered for the current body. Never in a demo.
 */
export function statsNoticeAllowed(role: "owner" | "organizer"): boolean {
  if (role !== "owner" || config.demo.enabled || statsSource() === "env") return false;
  if (readSetting(NOTICE_KEY) === NOTICE_ANSWERED) return false;
  return reconcileStats() !== null;
}
