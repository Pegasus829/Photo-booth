import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch() * 1000)`;

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  /** Public identifier in the QR URL. Random suffix so slugs can't be guessed from the event name. */
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  eventDate: text("event_date"),
  accentColor: text("accent_color").notNull().default("#f59e0b"),
  /** bcrypt hash; null means the QR code alone grants access. */
  accessCodeHash: text("access_code_hash"),
  uploadsOpen: integer("uploads_open", { mode: "boolean" }).notNull().default(true),
  /** Epoch ms after which uploads close automatically; null = never. */
  uploadsCloseAt: integer("uploads_close_at"),
  moderation: text("moderation", { enum: ["post", "pre"] }).notNull().default("post"),
  captureMode: text("capture_mode", { enum: ["camera", "picker", "both"] }).notNull().default("camera"),
  askGuestName: integer("ask_guest_name", { mode: "boolean" }).notNull().default(true),
  /** Guests may send short videos too (see MAX_VIDEO_SECONDS / MAX_VIDEO_MB). Off by default: they weigh 50 photos each. */
  allowVideos: integer("allow_videos", { mode: "boolean" }).notNull().default(false),
  /**
   * Opens a live camera inside the guest page as soon as it loads (one permission
   * prompt), instead of a shutter that hands over to the phone's camera app. Off
   * by default: the camera app takes better photos (see docs/admin-guide.md).
   * Falls back to the camera app wherever the browser can't open the camera.
   */
  liveCamera: integer("live_camera", { mode: "boolean" }).notNull().default(false),
  /** Guests may pick a filter before shooting; applied in the browser, before the upload. */
  captureFilters: integer("capture_filters", { mode: "boolean" }).notNull().default(false),
  /** Drawn around every guest photo in the browser: `none`, `print`, `border`, `stamp`, `film`, `gold`, `night`, or `birthday`. */
  frame: text("frame", { enum: ["none", "print", "border", "stamp", "film", "gold", "night", "birthday"] }).notNull().default("none"),
  maxPhotosPerGuest: integer("max_photos_per_guest").notNull().default(0),
  /** Language guests see unless they pick one; null follows each guest's browser. */
  defaultLocale: text("default_locale", { enum: ["en", "fr", "it", "es", "de"] }),
  /** JSON, read through `parseQrStyle`: null means the default style. */
  qrStyle: text("qr_style"),
  /** JSON, read through `readWallStyle`: null means the default wall. */
  wallStyle: text("wall_style"),
  /**
   * JSON, read through `readGuestPage`: the hosts' own guest page (picture,
   * fonts, texts, invitation). Null, or `enabled: false`, is the standard page.
   */
  guestPage: text("guest_page"),
  /** Epoch ms of the last logo upload, null without a logo. Doubles as a cache-buster in URLs. */
  logoVersion: integer("logo_version"),
  // ---- After the event: what runs once uploads close (see lib/mail/automation.ts) ----
  collectGuestEmails: integer("collect_guest_emails", { mode: "boolean" }).notNull().default(false),
  notifyAdminSummary: integer("notify_admin_summary", { mode: "boolean" }).notNull().default(true),
  emailGuestsGallery: integer("email_guests_gallery", { mode: "boolean" }).notNull().default(false),
  galleryLinkDays: integer("gallery_link_days").notNull().default(30),
  galleryLinkDownload: integer("gallery_link_download", { mode: "boolean" }).notNull().default(true),
  galleryMailIncludesPassword: integer("gallery_mail_includes_password", { mode: "boolean" }).notNull().default(true),
  galleryLinkFavorites: integer("gallery_link_favorites", { mode: "boolean" }).notNull().default(false),
  /** JSON `[{ id, label }]`, read through `readChallenges`: photo prompts guests can pick before shooting. */
  challenges: text("challenges").notNull().default("[]"),
  /** Guests can leave a written or voice message for the hosts. */
  guestbookEnabled: integer("guestbook_enabled", { mode: "boolean" }).notNull().default(false),
  guestbookVoice: integer("guestbook_voice", { mode: "boolean" }).notNull().default(true),
  /** Visible messages also appear behind gallery links (they're the guests' words: off by default). */
  guestbookInGallery: integer("guestbook_in_gallery", { mode: "boolean" }).notNull().default(false),
  /**
   * Whether guests see each other's visible photos: `off` (each guest only their
   * own, the default), `during` (as soon as they are visible), `after` (once the
   * event has ended). Never pending or hidden ones, never others' originals.
   */
  sharedAlbum: text("shared_album", { enum: ["off", "during", "after"] }).notNull().default("off"),
  /**
   * Guests can put a heart on the visible photos of the shared album (see
   * `reactionsOpen`). Only applies while the album is shared; on by default.
   */
  guestReactions: integer("guest_reactions", { mode: "boolean" }).notNull().default(true),
  /**
   * Guests can write a short caption on their own photos (see `captionsOpen`).
   * On by default; off, guests can't write one and see none (the hosts still do).
   */
  guestCaptions: integer("guest_captions", { mode: "boolean" }).notNull().default(true),
  /** Secret of the photo booth link (`/e/<slug>/booth?key=`); null when the booth is off. A new one revokes the old link. */
  boothKey: text("booth_key"),
  /** Set once the end-of-event automation ran: it never runs twice for the same event. */
  endedAt: integer("ended_at"),
  // ---- Souvenir album: the hosts' "best of", published to guests (see lib/souvenir) ----
  /** Last time the selection was computed (by hand or when the event ended); null before. */
  souvenirGeneratedAt: integer("souvenir_generated_at"),
  /** Set once the hosts (or the automatic sending) published it: guests were told once, never again. */
  souvenirPublishedAt: integer("souvenir_published_at"),
  /** The hosts' few words at the top of the souvenir page and of the thank-you email. Plain text. */
  souvenirMessage: text("souvenir_message").notNull().default(""),
  /** Publish and email it on its own when the event ends. Off: it waits for the hosts. */
  souvenirAutoSend: integer("souvenir_auto_send", { mode: "boolean" }).notNull().default(false),
  /** How many photos the selection proposes (see SOUVENIR_SIZE in lib/souvenir/select.ts). */
  souvenirSize: integer("souvenir_size").notNull().default(40),
  /** The selection may take videos too. Off: photos only. */
  souvenirVideos: integer("souvenir_videos", { mode: "boolean" }).notNull().default(false),
  // ---- Moments: the event's programme (see lib/moments.ts) ----
  /**
   * JSON `[{ id, label, start, end }]`, read through `readMoments`: start and end
   * are wall-clock times (`2026-06-20T15:00`) in `timeZone`, end null when the
   * moment lasts until the next one. Photos are sorted into them on the fly.
   */
  moments: text("moments").notNull().default("[]"),
  /** IANA zone the programme (and EXIF dates without an offset) are read in; null: the instance's `TZ`. */
  timeZone: text("time_zone"),
  /**
   * "Find my photos": guests may look for themselves with a selfie. Off by
   * default, and only once the instance allows it (FACE_SEARCH). Set through
   * its own route, never the event form: turning it on takes the hosts'
   * acknowledgement. The prints themselves live in faces.db (see lib/faces).
   */
  faceSearch: integer("face_search", { mode: "boolean" }).notNull().default(false),
  /**
   * JSON, read through `readAutoModeration` (lib/moderation/settings.ts): what each
   * automatic check does here, `off`, `flag` (listed under "To review") or `hold`
   * (also set aside until the hosts approve). `{}`: the defaults, nothing held.
   */
  autoModeration: text("auto_moderation").notNull().default("{}"),
  /** JSON, read through `readGames`: the live games (leaderboard, bingo, vote). Null: every game off. */
  games: text("games"),
  createdAt: integer("created_at").notNull().default(now),
});

export const photos = sqliteTable(
  "photos",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    guestId: text("guest_id").notNull(),
    guestName: text("guest_name"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    bytes: integer("bytes").notNull(),
    /**
     * Null for a photo. For a video, its container: the `original` file is then
     * the video itself (see `photoKey`), `display` and `thumb` its poster frame.
     */
    mediaType: text("media_type", { enum: ["video/mp4", "video/quicktime", "video/webm"] }),
    durationMs: integer("duration_ms"),
    status: text("status", { enum: ["visible", "pending", "hidden"] }).notNull(),
    downloads: integer("downloads").notNull().default(0),
    /** The hosts' pick: a "best of" ZIP, gallery links limited to it, the wall and slideshow. */
    favorite: integer("favorite", { mode: "boolean" }).notNull().default(false),
    /** One of the event's challenge ids, or null. Kept when the challenge is later removed: the photo still answered it. */
    challengeId: text("challenge_id"),
    /** Where the guest scanned from (a table's own QR code), null from the event's main code. */
    spotId: text("spot_id").references(() => spots.id, { onDelete: "set null" }),
    /** Variance of the Laplacian at 512 px (see lib/images/analysis.ts); null until analysed. */
    sharpness: integer("sharpness"),
    /** 64-bit difference hash, hex; null until analysed. */
    hash: text("hash"),
    /** The event's earliest photo this one repeats (a burst, the same shot twice); cleared when that one goes. */
    duplicateOf: text("duplicate_of").references((): AnySQLiteColumn => photos.id, { onDelete: "set null" }),
    /** Mean luma at 512 px, 0–255 (see lib/images/analysis.ts); null until analysed, -1 when the file couldn't be read. */
    brightness: integer("brightness"),
    /** Standard deviation of that luma: near 0 for a uniform frame (a photo taken in a pocket). */
    contrast: integer("contrast"),
    /** Nudity probability in percent, from the local model (lib/moderation/nudity.ts); null when not checked. */
    nudity: integer("nudity"),
    /** The nudity check: `queued` (waiting for the background queue), `done`, `failed` (unreadable); null when never asked. */
    nudityCheck: text("nudity_check", { enum: ["queued", "done", "failed"] }),
    /** Set aside by the automatic moderation: pending although the event shows photos at once, until the hosts decide. */
    held: integer("held", { mode: "boolean" }).notNull().default(false),
    /** When the hosts dealt with its flags ("Keep", an approval of a held photo): it leaves "To review". */
    reviewedAt: integer("reviewed_at"),
    /**
     * The `Idempotency-Key` the guest's phone sent with it (see lib/uploadKey.ts):
     * a resend of the same capture finds this row instead of storing a copy.
     * Null for uploads without one (older pages, the photographer import).
     */
    uploadKey: text("upload_key"),
    /** The guest's caption, normalized (see lib/caption.ts): plain text, 140 code points at most. */
    caption: text("caption"),
    /**
     * Null without a caption. `visible` or `pending` follow the event's moderation
     * when the guest writes it; `hidden` is the hosts' call and locks it: with a
     * null `caption` too, the hosts removed it, and the guest can't write another.
     */
    captionStatus: text("caption_status", { enum: ["visible", "pending", "hidden"] }),
    /** The hosts wrote the caption: theirs to change, the guest can't any more. */
    captionByHost: integer("caption_by_host", { mode: "boolean" }).notNull().default(false),
    /**
     * When it was taken, from its EXIF date when there is one and it can be
     * trusted (see lib/exifDate.ts); null otherwise, and the upload time stands in.
     */
    takenAt: integer("taken_at"),
    /**
     * The EXIF date as written (`2026-06-20T15:04:05`) when it carried no time
     * zone: `takenAt` was read in the event's zone, and is read again if it changes.
     */
    takenLocal: text("taken_local"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [
    index("photos_event_idx").on(t.eventId, t.createdAt),
    index("photos_guest_idx").on(t.eventId, t.guestId),
    index("photos_spot_idx").on(t.spotId),
    // A photo's duplicates (its group), and the foreign key's "set null" when one goes.
    index("photos_duplicate_idx").on(t.duplicateOf),
    index("photos_nudity_check_idx").on(t.nudityCheck),
    // Scoped to the guest: another guest's key, even the same one, never finds this row.
    // Null keys never collide (SQLite unique indexes let NULLs repeat).
    uniqueIndex("photos_upload_key_idx").on(t.eventId, t.guestId, t.uploadKey),
  ],
);

/**
 * One guest's heart on one photo: at most one per guest and photo (the unique
 * index settles two taps racing each other). Guests see how many, never who.
 * Goes with the photo and with the event; only visible photos count.
 */
export const photoReactions = sqliteTable(
  "photo_reactions",
  {
    photoId: text("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    // Copied from the photo: an event's totals and one guest's hearts read one index range.
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** The guest session's id (`gr_guest` cookie), as on photos. */
    guestId: text("guest_id").notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [uniqueIndex("photo_reactions_photo_guest_idx").on(t.photoId, t.guestId), index("photo_reactions_event_idx").on(t.eventId, t.guestId)],
);

/**
 * The souvenir album of an event: its photos in order. `source` says how a row
 * got there: `auto` (picked by the selection), `host` (added by the hosts) or
 * `removed` (taken out by the hosts: kept so regenerating never brings it back).
 * Pinned rows keep their place when the selection is computed again.
 */
export const souvenirPhotos = sqliteTable(
  "souvenir_photos",
  {
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    photoId: text("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    /** Order on the souvenir page, 0 first; -1 for a removed row. */
    position: integer("position").notNull(),
    pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
    source: text("source", { enum: ["auto", "host", "removed"] }).notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.photoId] }), index("souvenir_photos_event_idx").on(t.eventId, t.position), index("souvenir_photos_photo_idx").on(t.photoId)],
);

/**
 * A place of the event with its own QR code ("Table 5", "Dance floor"): photos
 * sent after scanning it are tagged with it. Deleting one keeps its photos.
 */
export const spots = sqliteTable(
  "spots",
  {
    /** Short and random: it goes in the QR code (`?at=`), and a short URL keeps the code easy to scan. */
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    /** Order in the hosts' list, 0 first: the photo filter, the stats and the printed cards follow it. */
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("spots_event_idx").on(t.eventId, t.position)],
);

/**
 * Guestbook: a few words and/or a voice note for the hosts. Moderated like
 * photos; the audio file sits next to the event's photos in storage.
 */
export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    guestId: text("guest_id").notNull(),
    guestName: text("guest_name"),
    text: text("text").notNull().default(""),
    /** Container of the voice note (`webm`, `ogg`, `m4a`, `mp3`), null without one. */
    audioExt: text("audio_ext"),
    audioBytes: integer("audio_bytes"),
    /** Measured by the recorder; informative only, the size cap is what bounds a note. */
    audioSeconds: integer("audio_seconds"),
    status: text("status", { enum: ["visible", "pending", "hidden"] }).notNull(),
    /** The place the guest's phone was at when they wrote it (see `photos.spotId`), null without one. */
    spotId: text("spot_id").references(() => spots.id, { onDelete: "set null" }),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("messages_event_idx").on(t.eventId, t.createdAt), index("messages_guest_idx").on(t.eventId, t.guestId), index("messages_spot_idx").on(t.spotId)],
);

/** Append-only log behind every stat in the dashboard. */
export const activity = sqliteTable(
  "activity",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    eventId: text("event_id").references(() => events.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: ["view", "unlock", "unlock_failed", "upload", "download", "zip", "login", "login_failed"],
    }).notNull(),
    guestId: text("guest_id"),
    createdAt: integer("created_at").notNull().default(now),
  },
  // By time first: the dashboard series of every event over the last 30 days.
  (t) => [index("activity_event_idx").on(t.eventId, t.type, t.createdAt), index("activity_created_idx").on(t.createdAt, t.type)],
);

/** Read-only access to an event's visible photos, by link + password, made by the admin. */
export const shareLinks = sqliteTable(
  "share_links",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** 32 random characters in the URL: guessing one is out of reach. */
    token: text("token").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    label: text("label").notNull().default(""),
    allowDownload: integer("allow_download", { mode: "boolean" }).notNull().default(true),
    /** Only the photos the hosts marked as favorites, instead of every visible one. */
    favoritesOnly: integer("favorites_only", { mode: "boolean" }).notNull().default(false),
    /** The souvenir album's link: it shows the hosts' selection only (see `souvenirPhotos`). */
    souvenir: integer("souvenir", { mode: "boolean" }).notNull().default(false),
    /**
     * Souvenir links only: the password, sealed (lib/crypto/secretBox), so the
     * hosts can read it again to pass it on. Null for every other link: their
     * password exists only as `passwordHash`.
     */
    passwordSealed: text("password_sealed"),
    expiresAt: integer("expires_at"),
    revokedAt: integer("revoked_at"),
    views: integer("views").notNull().default(0),
    lastUsedAt: integer("last_used_at"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [index("share_links_event_idx").on(t.eventId)],
);

/** A guest who asked to receive the album by email. Deleted with the event. */
export const guestContacts = sqliteTable(
  "guest_contacts",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    guestId: text("guest_id").notNull(),
    email: text("email").notNull(),
    locale: text("locale", { enum: ["en", "fr", "it", "es", "de"] }).notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [uniqueIndex("guest_contacts_guest_idx").on(t.eventId, t.guestId)],
);

/**
 * Every email goes through this queue, so a mail server that's down loses
 * nothing: the scheduler retries with backoff. `dedupeKey` makes enqueueing
 * idempotent (the same alert or end-of-event mail is never queued twice).
 */
export const outbox = sqliteTable(
  "outbox",
  {
    id: text("id").primaryKey(),
    to: text("to").notNull(),
    subject: text("subject").notNull(),
    html: text("html").notNull(),
    text: text("text").notNull(),
    kind: text("kind").notNull(),
    eventId: text("event_id").references(() => events.id, { onDelete: "cascade" }),
    dedupeKey: text("dedupe_key").unique(),
    /**
     * The gallery link the email carries, for the souvenir album: a link
     * revoked or expired before the email leaves means it's never sent.
     */
    shareId: text("share_id"),
    status: text("status", { enum: ["pending", "sent", "failed"] }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: integer("next_attempt_at").notNull().default(now),
    lastError: text("last_error"),
    createdAt: integer("created_at").notNull().default(now),
    sentAt: integer("sent_at"),
  },
  (t) => [index("outbox_status_idx").on(t.status, t.nextAttemptAt)],
);

/**
 * People who sign in to the admin. Owners see and run everything; organizers
 * only the events assigned to them in `account_events`.
 */
export const accounts = sqliteTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    /**
     * Lowercase, internal since sign-in moved to the email: what an account
     * without an email (made before that) still signs in with, and what
     * ADMIN_USERNAME names. Made from the email for new accounts.
     */
    username: text("username").notNull().unique(),
    name: text("name").notNull().default(""),
    /**
     * What this person signs in with, and where their alerts and event
     * summaries go. Trimmed, lowercase, unique. Null only on an account made
     * before sign-in moved to the email (or one whose address an older
     * account already had then), which signs in with its username.
     */
    email: text("email"),
    /**
     * A new address the account asked for itself, not confirmed yet: it signs
     * nothing in, blocks no one and links no identity until the link sent to
     * it is opened (`emailTokenHash`, sha256, until `emailTokenExpiresAt`).
     */
    pendingEmail: text("pending_email"),
    emailTokenHash: text("email_token_hash"),
    emailTokenExpiresAt: integer("email_token_expires_at"),
    passwordHash: text("password_hash").notNull(),
    /**
     * False for an account created by single sign-on, whose password is a
     * random one nobody knows: it re-authenticates through its provider. True
     * again once a password is set for it.
     */
    passwordLogin: integer("password_login", { mode: "boolean" }).notNull().default(true),
    /** `issuer|subject` of the single sign-on identity linked to this account; null without one. */
    oidcSubject: text("oidc_subject").unique(),
    role: text("role", { enum: ["owner", "organizer"] }).notNull(),
    /** Stored in the session cookie and bumped on password change: older cookies stop working. */
    sessionVersion: integer("session_version").notNull().default(1),
    lastLoginAt: integer("last_login_at"),
    /** Two-step verification: the TOTP secret, sealed. Null when off. */
    totpSecret: text("totp_secret"),
    /** A secret being set up, sealed, until a first code confirms it. */
    totpPending: text("totp_pending"),
    /** The last step a code was accepted for: a code can't be used twice. */
    totpLastStep: integer("totp_last_step"),
    /** JSON array of hashed single-use recovery codes. */
    recoveryCodes: text("recovery_codes"),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [uniqueIndex("accounts_email_unique").on(t.email).where(sql`${t.email} is not null`)],
);

export const accountEvents = sqliteTable(
  "account_events",
  {
    accountId: text("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.eventId] }), index("account_events_event_idx").on(t.eventId)],
);

/** Same queue as `outbox`, for webhooks: retried with backoff, deduplicated, kept for the admin to inspect. */
export const webhookDeliveries = sqliteTable(
  "webhook_deliveries",
  {
    id: text("id").primaryKey(),
    /** Id of the webhook in the `webhooks` setting; deliveries of a deleted webhook are dropped when processed. */
    webhookId: text("webhook_id").notNull(),
    kind: text("kind").notNull(),
    /** The notice as JSON; formatted for the webhook's type when sent, so a type change applies to retries. */
    payload: text("payload").notNull(),
    dedupeKey: text("dedupe_key").unique(),
    status: text("status", { enum: ["pending", "sent", "failed"] }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: integer("next_attempt_at").notNull().default(now),
    lastError: text("last_error"),
    createdAt: integer("created_at").notNull().default(now),
    sentAt: integer("sent_at"),
  },
  (t) => [index("webhook_deliveries_status_idx").on(t.status, t.nextAttemptAt)],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/**
 * An owner's invitation to join the admin: a single-use link, emailed or copied.
 * Only the SHA-256 of its token is kept, so a copy of the database opens nothing.
 */
export const invitations = sqliteTable("invitations", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  email: text("email").notNull(),
  role: text("role", { enum: ["owner", "organizer"] }).notNull(),
  /** JSON array of event ids, for an organizer. */
  eventIds: text("event_ids").notNull().default("[]"),
  invitedBy: text("invited_by").references(() => accounts.id, { onDelete: "set null" }),
  expiresAt: integer("expires_at").notNull(),
  acceptedAt: integer("accepted_at"),
  createdAt: integer("created_at").notNull().default(now),
});

/** An album sent to the cloud (WebDAV): one row per run, with its progress. */
export const cloudExports = sqliteTable(
  "cloud_exports",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    scope: text("scope", { enum: ["visible", "favorites"] }).notNull(),
    status: text("status", { enum: ["pending", "running", "done", "failed"] }).notNull().default("pending"),
    done: integer("done").notNull().default(0),
    total: integer("total").notNull().default(0),
    error: text("error"),
    createdAt: integer("created_at").notNull().default(now),
    finishedAt: integer("finished_at"),
  },
  (t) => [index("cloud_exports_event_idx").on(t.eventId, t.createdAt)],
);

/**
 * Library sync (see lib/library): what an event sends to one of the photo
 * libraries the owners set up (Immich, a Nextcloud). One row per event and
 * destination, made when an owner first saves it; off until then.
 */
export const librarySyncTargets = sqliteTable(
  "library_sync_targets",
  {
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    destination: text("destination", { enum: ["immich", "webdav"] }).notNull(),
    enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
    /** New photos go as they are published. Off: only "Send now" sends. */
    auto: integer("auto", { mode: "boolean" }).notNull().default(true),
    scope: text("scope", { enum: ["visible", "favorites"] }).notNull().default("visible"),
    videos: integer("videos", { mode: "boolean" }).notNull().default(true),
    /** Immich: the album's name (empty: no album). WebDAV: the event's folder under the destination's. */
    album: text("album").notNull().default(""),
    /** Immich: the id of that album once found or created, null until then (or after a rename). */
    remoteAlbumId: text("remote_album_id"),
    createdAt: integer("created_at").notNull().default(now),
    updatedAt: integer("updated_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.destination] })],
);

/**
 * One photo on its way to (or already in) one destination: the record that
 * keeps the sync from ever sending it twice, restarts included. `sent` rows are
 * kept for as long as the photo exists; nothing is ever deleted on the other side.
 */
export const librarySyncItems = sqliteTable(
  "library_sync_items",
  {
    destination: text("destination", { enum: ["immich", "webdav"] }).notNull(),
    photoId: text("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "sent", "failed"] }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: integer("next_attempt_at").notNull().default(now),
    lastError: text("last_error"),
    /** Immich: the asset's id. WebDAV: the file's path under the root. */
    remoteId: text("remote_id"),
    sentAt: integer("sent_at"),
    createdAt: integer("created_at").notNull().default(now),
    updatedAt: integer("updated_at").notNull().default(now),
  },
  (t) => [
    primaryKey({ columns: [t.destination, t.photoId] }),
    index("library_sync_items_due_idx").on(t.status, t.nextAttemptAt),
    index("library_sync_items_event_idx").on(t.eventId, t.destination, t.status),
  ],
);

/**
 * A printable photo book (PDF) of an event, generated in the background (see
 * lib/book). The file is `<eventId>/books/<id>.pdf` in storage once `done`.
 */
export const photoBooks = sqliteTable(
  "photo_books",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** JSON, read through `readBookOptions`: selection, format, cover, captions… */
    options: text("options").notNull(),
    status: text("status", { enum: ["pending", "running", "done", "failed"] }).notNull().default("pending"),
    /** Photos placed so far, out of `total`. */
    done: integer("done").notNull().default(0),
    total: integer("total").notNull().default(0),
    pages: integer("pages"),
    bytes: integer("bytes"),
    error: text("error"),
    createdAt: integer("created_at").notNull().default(now),
    finishedAt: integer("finished_at"),
  },
  (t) => [index("photo_books_event_idx").on(t.eventId, t.createdAt)],
);

/**
 * A "photo of the night" vote the hosts started. One event runs one at a time:
 * its latest row is the current vote, open until the hosts close it.
 */
export const gameVotes = sqliteTable(
  "game_votes",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["open", "closed"] }).notNull().default("open"),
    /** How the hosts picked the photos: their favorites, the most loved, or by hand. */
    source: text("source", { enum: ["favorites", "loved", "manual"] }).notNull(),
    /** Set when closed: the candidate with the most votes, null without any vote. */
    winnerPhotoId: text("winner_photo_id").references(() => photos.id, { onDelete: "set null" }),
    createdAt: integer("created_at").notNull().default(now),
    closedAt: integer("closed_at"),
  },
  (t) => [index("game_votes_event_idx").on(t.eventId, t.createdAt)],
);

/** The photos of a vote, in the hosts' order, with their tally. A deleted photo leaves the vote. */
export const gameVotePhotos = sqliteTable(
  "game_vote_photos",
  {
    voteId: text("vote_id")
      .notNull()
      .references(() => gameVotes.id, { onDelete: "cascade" }),
    photoId: text("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    votes: integer("votes").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.voteId, t.photoId] }), index("game_vote_photos_photo_idx").on(t.photoId)],
);

/**
 * Who voted, never for what: a keyed hash of the guest session per vote (see
 * lib/games/vote.ts) makes a second ballot from the same session fail on the
 * primary key, while the choice itself only adds one to a tally in
 * `gameVotePhotos`. Nothing links a ballot to a photo.
 */
export const gameVoteBallots = sqliteTable(
  "game_vote_ballots",
  {
    voteId: text("vote_id")
      .notNull()
      .references(() => gameVotes.id, { onDelete: "cascade" }),
    voterKey: text("voter_key").notNull(),
  },
  (t) => [primaryKey({ columns: [t.voteId, t.voterKey] })],
);

/** A guest's bingo, recorded the first time it is seen: the wall announces it once. */
export const gameBingos = sqliteTable(
  "game_bingos",
  {
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    guestId: text("guest_id").notNull(),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.guestId] })],
);

export type EventRow = typeof events.$inferSelect;
export type PhotoBookRow = typeof photoBooks.$inferSelect;
export type PhotoRow = typeof photos.$inferSelect;
export type SpotRow = typeof spots.$inferSelect;
export type SouvenirPhotoRow = typeof souvenirPhotos.$inferSelect;
export type PhotoReactionRow = typeof photoReactions.$inferSelect;
export type ActivityType = (typeof activity.$inferInsert)["type"];
export type ShareLinkRow = typeof shareLinks.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type GuestContactRow = typeof guestContacts.$inferSelect;
export type OutboxRow = typeof outbox.$inferSelect;
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect;
export type AccountRow = typeof accounts.$inferSelect;
export type InvitationRow = typeof invitations.$inferSelect;
export type CloudExportRow = typeof cloudExports.$inferSelect;
export type AccountRole = AccountRow["role"];
export type LibrarySyncTargetRow = typeof librarySyncTargets.$inferSelect;
export type LibrarySyncItemRow = typeof librarySyncItems.$inferSelect;
