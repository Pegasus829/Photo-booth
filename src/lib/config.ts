import path from "node:path";

/**
 * Every runtime setting is read here and nowhere else, so the full list of
 * knobs lives in one file (mirrored in `.env.example` and `docs/configuration.md`).
 */

/**
 * A whole number written in digits (an optional sign, spaces around it
 * ignored); unset or blank keeps the default. Anything else stops the server,
 * like a value out of range: `1e3`, `25MB` or `2.5` are refused, not read as
 * 1, 25 or 2 the way Number.parseInt would.
 */
export function int(name: string, fallback: number, min = 0, max = Number.POSITIVE_INFINITY): number {
  const raw = process.env[name];
  const text = raw?.trim();
  if (!text) return fallback;
  // `+ 0` turns "-0" into 0.
  const value = /^[+-]?\d+$/.test(text) ? Number(text) + 0 : Number.NaN;
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    const range = max === Number.POSITIVE_INFINITY ? `>= ${min}` : `between ${min} and ${max}`;
    throw new Error(`${name} must be an integer ${range} (got "${raw}")`);
  }
  return value;
}

/**
 * A switch: `true`/`false`, `1`/`0`, `yes`/`no` or `on`/`off`, in any case,
 * spaces around ignored; unset or blank keeps the default. Anything else
 * stops the server, like any invalid setting: `TRUST_PROXY=ture` must not
 * quietly mean off.
 */
export function bool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  const text = raw?.trim().toLowerCase();
  if (!text) return fallback;
  if (["1", "true", "yes", "on"].includes(text)) return true;
  if (["0", "false", "no", "off"].includes(text)) return false;
  throw new Error(`${name} must be true or false (also 1/0, yes/no, on/off; got "${raw}")`);
}

function oneOf<T extends string>(name: string, allowed: readonly T[], fallback: T): T {
  const raw = process.env[name]?.trim() as T | undefined;
  if (!raw) return fallback;
  if (!allowed.includes(raw)) {
    throw new Error(`${name} must be one of ${allowed.join(", ")} (got "${raw}")`);
  }
  return raw;
}

/**
 * An email address, trimmed and lowercase; unset or blank is "". Anything
 * else is ignored, as if unset, with one warning: before it was a sign-in
 * address it was only where alerts go, and an odd value there must not stop
 * an instance that ran with it.
 */
const warnedEmail = globalThis as unknown as { guestrollEmailWarned?: Record<string, string> };

function email(name: string): string {
  const raw = process.env[name];
  if (!raw?.trim()) return "";
  const value = parseEmail(raw);
  if (value) return value;
  // Once per value and process: each server bundle evaluates this module on its own.
  const seen = (warnedEmail.guestrollEmailWarned ??= {});
  if (seen[name] !== raw) {
    seen[name] = raw;
    console.warn(`[config] ${name} must be an email address (got "${raw}"): ignored, as if unset (no sign-in address, no alerts to it).`);
  }
  return "";
}

/**
 * HOME_PAGE only changes what the root URL looks like: a typo there must not
 * stop the instance (and every guest's page with it), unlike the settings
 * read by `oneOf`. It logs a warning and keeps the default.
 */
const warned = globalThis as unknown as { guestrollHomePageWarned?: string };

function homePage(): "showcase" | "minimal" {
  const raw = process.env.HOME_PAGE?.trim();
  if (!raw || raw === "showcase" || raw === "minimal") return (raw as "showcase" | "minimal" | undefined) || "showcase";
  // Once per value and process: each server bundle evaluates this module on its own.
  if (warned.guestrollHomePageWarned !== raw) {
    warned.guestrollHomePageWarned = raw;
    console.warn(`HOME_PAGE must be showcase or minimal (got "${raw}"): showing the showcase page.`);
  }
  return "showcase";
}

import { analyticsFromEnv } from "./analytics/settings";
import { statsFromEnv } from "./anonymousStats/settings";
import { parseEmail } from "./email";
import { CAPTURE_MODES, LOCALES } from "./constants";
import { applyDeprecatedEnv } from "./deprecatedEnv";

export { CAPTURE_MODES, LOCALES, type CaptureMode, type Locale } from "./constants";

// Before anything below reads the environment: renamed variables still work
// under their old name, with a warning (docs/stability.md).
applyDeprecatedEnv();

// The data folder is runtime state, not code: keep the build tracer out of it.
const dataDir = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || "./data");

export const config = {
  appName: process.env.APP_NAME?.trim() || "Guestroll",
  /** Public origin, used for QR codes. Falls back to the request host when unset. */
  publicUrl: process.env.PUBLIC_URL?.replace(/\/+$/, "") || "",
  locale: oneOf("DEFAULT_LOCALE", LOCALES, "en"),
  /** false = ignore the browser's language and use DEFAULT_LOCALE (unless the album or the visitor chose). */
  detectBrowserLocale: bool("DETECT_BROWSER_LOCALE", true),

  dataDir,
  dbFile: path.join(/*turbopackIgnore: true*/ dataDir, "guestroll.db"),
  uploadsDir: path.join(/*turbopackIgnore: true*/ dataDir, "uploads"),
  secretFile: path.join(/*turbopackIgnore: true*/ dataDir, ".session-secret"),

  /** The owner account created on first start, whose password ADMIN_PASSWORD controls. */
  adminUsername: (process.env.ADMIN_USERNAME?.trim() || "admin").toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || "",
  sessionSecret: process.env.SESSION_SECRET || "",
  /** Only trust X-Forwarded-For when a reverse proxy we control sets it. */
  trustProxy: bool("TRUST_PROXY", false),
  secureCookies: bool("SECURE_COOKIES", process.env.NODE_ENV === "production"),

  maxUploadBytes: int("MAX_UPLOAD_MB", 25, 1) * 1024 * 1024,
  maxImagePixels: int("MAX_IMAGE_MEGAPIXELS", 80, 1) * 1_000_000,
  /** Images decoded and re-encoded at once, and how many may wait for a slot before uploads get a 429. */
  // Decoded pixels sit outside the upload memory budget: 48 MP photos at 16 at
  // once took 3.7 GB, against 2.5 GB at 3. Hence a ceiling of 8.
  imageQueueConcurrency: int("IMAGE_QUEUE_CONCURRENCY", 3, 1, 8),
  // Bodies waiting stay within the upload memory budget; the ceiling is about
  // time: the last one in line must be answered before the proxy gives up.
  // 0 means no waiting room: past the running ones, every upload gets a 429.
  imageQueueWaiting: int("IMAGE_QUEUE_WAITING", 12, 0, 100),
  /**
   * The nudity check of the automatic moderation (lib/moderation/nudity.ts): a
   * model shipped in the image, run on this server, never downloaded. `false`
   * takes the check away from every event (a small board short of memory).
   */
  nudityDetection: bool("NUDITY_DETECTION", true),
  // A phone films 1080p at about 2 MB a second, 4K at 6: a minute of 1080p fits.
  // Videos are kept as filmed, never re-encoded: the server has no ffmpeg to spare.
  maxVideoBytes: int("MAX_VIDEO_MB", 200, 1) * 1024 * 1024,
  maxVideoSeconds: int("MAX_VIDEO_SECONDS", 60, 1),
  defaultCaptureMode: oneOf("DEFAULT_CAPTURE_MODE", CAPTURE_MODES, "camera"),

  /**
   * SMTP from the environment. When SMTP_HOST is set, these win over anything
   * saved in Admin → Settings (see lib/mail/settings.ts).
   */
  smtp: {
    host: process.env.SMTP_HOST?.trim() || "",
    port: int("SMTP_PORT", 587, 1),
    secure: bool("SMTP_SECURE", false),
    user: process.env.SMTP_USER || "",
    password: process.env.SMTP_PASSWORD || "",
    from: process.env.SMTP_FROM?.trim() || "",
  },
  /**
   * Webhooks may target the local network (a self-hosted ntfy, Home Assistant).
   * Off by default: an owner's webhook could otherwise probe the server's own network.
   */
  webhookAllowPrivate: bool("WEBHOOK_ALLOW_PRIVATE", false),
  /** Same, for the cloud export: a Nextcloud at home is a common case. */
  cloudAllowPrivate: bool("CLOUD_ALLOW_PRIVATE", false),
  /**
   * The photo library sync (Immich, Nextcloud) may reach private networks:
   * 10/8, 172.16/12, 192.168/16, 100.64/10, fc00::/7. On by default: that's
   * where these servers run (a Docker network is 172.x).
   */
  libraryAllowLan: bool("LIBRARY_ALLOW_LAN", true),
  /** …and the host's loopback (127/8, ::1), for a server next to Guestroll with `network_mode: host`. Off by default. */
  libraryAllowLoopback: bool("LIBRARY_ALLOW_LOOPBACK", false),

  /** Lets a relay without TLS receive the SMTP login (same machine or trusted network only). */
  smtpAllowPlain: bool("SMTP_ALLOW_PLAIN", false),

  /** Bearer token of `/api/metrics` (Prometheus); the endpoint answers 404 without one. */
  metricsToken: process.env.METRICS_TOKEN || "",

  /**
   * Single sign-on (OpenID Connect): Authentik, Authelia, Keycloak, Google…
   * On when issuer, client id and secret are all set.
   */
  oidc: {
    issuer: process.env.OIDC_ISSUER?.trim().replace(/\/+$/, "") || "",
    clientId: process.env.OIDC_CLIENT_ID?.trim() || "",
    clientSecret: process.env.OIDC_CLIENT_SECRET || "",
    /** What the sign-in button says: "Sign in with {name}". */
    name: process.env.OIDC_NAME?.trim() || "SSO",
    /** Unknown people get an organizer account without events instead of a refusal. */
    autoCreate: bool("OIDC_AUTO_CREATE", false),
    /**
     * A first sign-in may link an organizer account by its email. Off by default:
     * many providers let people set their own email and still call it verified.
     */
    linkByEmail: bool("OIDC_LINK_BY_EMAIL", false),
  },

  /**
   * Recipient of admin alerts and summaries (Admin → Settings when unset), and
   * the sign-in address given to the ADMIN_USERNAME owner while it has none.
   */
  adminEmail: email("ADMIN_EMAIL"),

  /** How often time-based work runs (event endings, alerts, the mail queue). 0 disables it. */
  schedulerIntervalMs: int("SCHEDULER_INTERVAL_SECONDS", 60, 0) * 1000,

  /**
   * Where photos, logos and voice messages live. `local` is a folder under
   * DATA_DIR; `s3` is any S3-compatible bucket (AWS, MinIO, Backblaze B2,
   * Cloudflare R2…). The database always stays in DATA_DIR.
   */
  storage: {
    driver: oneOf("STORAGE_DRIVER", ["local", "s3"] as const, "local"),
    s3: {
      endpoint: process.env.S3_ENDPOINT?.replace(/\/+$/, "") || "",
      region: process.env.S3_REGION?.trim() || "us-east-1",
      bucket: process.env.S3_BUCKET?.trim() || "",
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      /** Folder inside the bucket, so one bucket can hold several instances. */
      prefix: (process.env.S3_PREFIX?.trim() || "").replace(/^\/+|\/+$/g, ""),
      /** `bucket.host/key` (virtual-hosted) needs DNS per bucket: MinIO and most self-hosted servers want path style. */
      forcePathStyle: bool("S3_FORCE_PATH_STYLE", true),
    },
  },

  /**
   * Scheduled backups. BACKUP_CRON (e.g. `0 3 * * *`) turns them on from the
   * environment; otherwise owners set them in the admin. The destination is a
   * folder, or an S3 bucket when BACKUP_S3_BUCKET is set: never the bucket
   * holding the photos themselves.
   */
  backup: {
    cron: process.env.BACKUP_CRON?.trim() || "",
    keep: int("BACKUP_KEEP", 7, 1),
    dir: path.resolve(/*turbopackIgnore: true*/ process.env.BACKUP_DIR || path.join(dataDir, "backups")),
    s3: {
      endpoint: process.env.BACKUP_S3_ENDPOINT?.replace(/\/+$/, "") || "",
      region: process.env.BACKUP_S3_REGION?.trim() || "us-east-1",
      bucket: process.env.BACKUP_S3_BUCKET?.trim() || "",
      accessKeyId: process.env.BACKUP_S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.BACKUP_S3_SECRET_ACCESS_KEY || "",
      prefix: (process.env.BACKUP_S3_PREFIX?.trim() || "").replace(/^\/+|\/+$/g, ""),
      forcePathStyle: bool("BACKUP_S3_FORCE_PATH_STYLE", true),
    },
  },
  /**
   * A public demo: seeded content, a shared `demo` account, a nightly reset,
   * and everything that leaves the instance (email, webhooks, updates,
   * backups) switched off.
   */
  demo: {
    enabled: bool("DEMO_MODE", false),
    resetCron: process.env.DEMO_RESET_CRON?.trim() || "0 4 * * *",
  },
  /** Ask GitHub every 12 hours whether a newer release exists. */
  updateCheck: bool("UPDATE_CHECK", true) && !bool("DEMO_MODE", false),
  /** The optional updater container (docker-compose profile `updater`): where it listens, and the token they share. */
  updater: {
    url: process.env.UPDATER_URL?.replace(/\/+$/, "") || "",
    token: process.env.UPDATER_TOKEN || "",
  },
  /**
   * What the root URL shows: `showcase` presents Guestroll (screenshots, how
   * it works, install); `minimal` is the instance name and a sign-in button.
   * Neither shows anything about the events.
   */
  homePage: homePage(),
  /**
   * Links to support the Guestroll project, on the home page and in the admin
   * (never on a guest's page). SUPPORT_LINKS=off removes them everywhere; see
   * lib/support.ts and lib/supportPrompt.ts.
   */
  support: {
    enabled: bool("SUPPORT_LINKS", true),
    urls: {
      kofi: process.env.SUPPORT_KOFI_URL,
      paypal: process.env.SUPPORT_PAYPAL_URL,
      github: process.env.SUPPORT_GITHUB_URL,
    },
  },
  /**
   * Web analytics for the people who run the instance (Matomo, Plausible or
   * Umami), off unless set. When ANALYTICS_PROVIDER is set, these win over
   * what an owner saved in Admin → Settings → System (see lib/analytics).
   */
  analytics: analyticsFromEnv(),
  /**
   * Anonymous usage statistics for the project's maintainer: on by default,
   * until an owner turns them off in Admin → Settings → System, or
   * ANONYMOUS_STATS decides (then it wins and the form is read-only). Never
   * in a demo. See lib/anonymousStats.
   */
  anonymousStats: statsFromEnv(),
  /**
   * "Find my photos": a guest takes a selfie and sees the album's photos they
   * appear in. Faces are biometric data: off unless FACE_SEARCH is on, then
   * off for every event until its hosts turn it on. Never in a public demo.
   * Prints are deleted FACE_SEARCH_KEEP_DAYS after the event ends. See lib/faces.
   */
  faceSearch: {
    enabled: bool("FACE_SEARCH", false) && !bool("DEMO_MODE", false),
    keepDays: int("FACE_SEARCH_KEEP_DAYS", 7, 0, 90),
  },
  /** Time zone of scheduled backups (and of stats): the container's TZ. */
  timeZone: process.env.TZ?.trim() || "UTC",

  rateLimit: {
    uploadsPerMinute: int("RATE_LIMIT_UPLOADS_PER_MINUTE", 30, 1),
    loginPerMinute: int("RATE_LIMIT_LOGIN_PER_MINUTE", 5, 1),
    unlockPerMinute: int("RATE_LIMIT_UNLOCK_PER_MINUTE", 10, 1),
  },
} as const;
