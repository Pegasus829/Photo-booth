# Changelog

Every release, what changed for the people who run Guestroll and the people who
use it. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and versions follow [Semantic Versioning](https://semver.org/). Each release's
notes on GitHub are this file's section for it.

**Upgrading** sections list what to check before updating. Database migrations
always run on their own at startup; take a backup first all the same
(Admin → Settings → Data).

## [Unreleased]

### Added

- **A live-wall switch to hide the guest link**: *Show the guest link*, on by
  default, keeps the address in the top-right. Turn it off to leave the corner
  empty. The link stays hidden while *Show the QR code in a corner* is on.

## [1.0.1] - 2026-12-11

### Fixed

- **The Spanish translation reads naturally in Latin America**: the guest
  page, the gallery and the emails now use neutral wording ("video",
  "celular", "Vence el" instead of Spain-only forms), awkward sentences were
  rephrased, and the "vivid" filter is now called "Vívido" instead of "Vivo"
  ("alive"). Thanks to @gardemia-desing
  ([#78](https://github.com/achedon12/guestroll/pull/78)).

## [1.0.0] - 2026-12-10

The first stable release. From now on, what is listed in the
[stability promise](docs/stability.md) stays compatible for every 1.x
release: no breaking change without a 2.0.

### Added

- **A public demo to try**, at <https://demo.guestroll.leoderoin.fr>, reset
  every hour: linked from the README, the website (home page and navigation
  bar), the Docker Hub page and an instance's showcase home page (not on an
  instance that is itself a demo).
- **A stability promise** ([docs/stability.md](docs/stability.md)): what stays compatible within a major version (environment variables,
  the addresses printed in QR codes and sent by email, the health and metrics
  endpoints, the data folder and backups, the Docker tags and architectures,
  the signed JSON webhooks, the capture component's contract, the anonymous
  statistics), what doesn't (the interface, its texts, the internal API
  routes, the database schema), and the rules: no breaking change without a
  major version, a deprecation warning for at least one minor release before
  anything is removed, and upgrades from any 0.x release.
- **Deprecated environment variables are announced at startup**: a renamed
  variable keeps working under its old name, with a `[config]` warning naming
  the new one and the major version that removes it. None is deprecated yet.
- **JSON webhooks can be checked against replays**: with a secret, each
  delivery now also carries `X-Guestroll-Timestamp` and
  `X-Guestroll-Signature-Timestamped`, an HMAC-SHA256 of the timestamp and the
  body, and the body a `format` field (`1`). `X-Guestroll-Signature` is
  unchanged, so existing receivers keep working. How to verify, with Node.js
  and Python examples and a 5-minute window:
  [Security](docs/security.md#verifying-a-json-webhook).
- **Supported versions** in [SECURITY.md](SECURITY.md): security fixes go to
  the latest 1.x minor release; 0.x gets none once 1.0.0 is out. Response
  targets for reports are listed there too.
- **The README opens with a short GIF** of the whole journey, from the QR code
  to the live wall, and the three commands that start an instance.

### Changed

- **Docker tags from 1.0.0**: `1.0.0`, `1.0`, `1` and `latest`. `latest` and
  the major tag now move only for the newest release: a later 0.x or an older
  1.x patch no longer takes them back, and `0` stays on the last 0.x release.
- **The default image is `:1`** in `docker-compose.yml`, the README and the
  docs, instead of `:latest`: it follows every 1.x release and never a 2.0.
  `.env.example` no longer sets `GUESTROLL_IMAGE` (it is commented out), so
  the release's install kit really runs the version its compose file pins.
- **Configuration docs**: the security table was split in two by the sign-in
  sections and is whole again; how switches (`true`/`false`) are read, what
  `TZ` applies to and the updater's `DOCKER_SOCKET` and
  `UPDATER_ALLOW_LOCAL_IMAGE` are now documented. The HTTP API page says which
  routes the stability promise covers, and lists the selfie search route of
  *Find my photos*. `.env.example` lists every setting again (twelve were
  missing, German among the languages too). The README, the Docker Hub page
  and the release's install kit link to the documentation website rather than
  the wiki.

- **Web analytics in a public demo**: still off by default, but on when the
  demo's operator sets `ANALYTICS_PROVIDER` (with `ANALYTICS_URL` and
  `ANALYTICS_SITE_ID`) in the environment, to count the demo's own visits.
  What the shared demo account saves in the admin is still ignored, and the
  usual rules hold: placeholder addresses and titles, Do Not Track and Global
  Privacy Control, no tracker on the booth or the wall.
- **The demo banner gives the next reset in the visitor's own time**
  ("everything resets in 23 minutes, at 11:00"), worked out by the browser,
  instead of a time in UTC.

### Fixed

- **A backup made by a newer version is refused on restore**, with a message
  saying which version made it, before anything changes. It used to be
  restored, leaving the older code to run on a database it doesn't know.

### Security

- **Request bodies are capped**: every JSON body sent to the API is limited
  (64 KB by default, more for the few admin routes that need it) and refused
  with `413` past it, whether its size is announced or not. Before, a body
  read before signing in had no limit, and a large enough one could exhaust
  the server's memory.
- **Links in emails no longer follow any request's host**: without
  `PUBLIC_URL`, the address used for links sent by email is now only taken
  from a signed-in admin's request, and only when it is a plain `http` or
  `https` address. A production server started without `PUBLIC_URL` warns in
  its log, and Admin → Settings → System reminds owners to set it.
- **Requests naming a Server Action are answered 404** before reaching
  Next.js: Guestroll has none, and they only filled the log.

### Upgrading

- **No database migration** in this release: the update only changes the
  code. Take a backup first all the same.
- **Switches only take the documented values**: `true`/`false`, `1`/`0`,
  `yes`/`no`, `on`/`off`, in any case. Any other value (`TRUST_PROXY=ture`,
  `FACE_SEARCH=enabled`) used to mean off without a word; it now stops the
  server at start with a `[config]` line naming the variable, like every other
  invalid setting. **Check your `.env` before updating.**
- **A backup made by a newer version is refused on restore**: keep the backup
  taken before updating, it can be restored on 1.0.0, but a backup made by a
  later release can't be restored on this one.
- **Follow the `:1` image**: it gets every 1.x release and never a 2.0.
  `GUESTROLL_IMAGE` in your `.env` still wins over the new default: if it
  says `:latest`, switch it to `:1` (or pin `:1.0.0`) to stay on 1.x when 2.0
  comes out. `0` stays on 0.11.0 and gets no more fixes.
- **JSON webhooks**: deliveries with a secret carry two new headers,
  `X-Guestroll-Timestamp` and `X-Guestroll-Signature-Timestamped`, and the
  body a `format` field. `X-Guestroll-Signature` is unchanged: existing
  receivers keep working without a change.
- **Set `PUBLIC_URL`** if you haven't: links in emails depend on it. An
  address remembered by an earlier version is kept only if it is a plain
  `http`/`https` address.

## [0.11.0] - 2026-12-10

### Upgrading

- **Six database migrations** (`0026` to `0031`) apply on their own at
  startup: photo library sync, custom guest page, automatic checks, find my
  photos, live games, moments and photo book. Take a backup first, as usual.
- **Every new feature is off until you turn it on**, per event (and per
  instance for find my photos). The one exception: the automatic checks
  flag blurry, dark, pocket and duplicate photos under **To review**, as the
  blurry and duplicate filters did, without setting any aside.
- **New variables**, all optional:
  - `LIBRARY_ALLOW_LAN` (default `true`): the photo library sync may reach
    private networks.
  - `LIBRARY_ALLOW_LOOPBACK` (default `false`): it may also reach the
    machine Guestroll runs on.
  - `NUDITY_DETECTION` (default `true`): offers the nudity check to events,
    each event still turns it on.
  - `FACE_SEARCH` (default `false`): makes *Find my photos* available to
    events.
  - `FACE_SEARCH_KEEP_DAYS` (default `7`): days the face descriptions are
    kept after an event.
  See [Configuration](docs/configuration.md).
- **The Docker image is about 35 MB larger** (the nudity model with
  TensorFlow.js, the face models with onnxruntime).
- **Custom guest page**: off for every event, existing or new: nothing
  changes for guests until the hosts turn it on. The update adds a column to
  the events table (migration `0027`).
- **Moments and photo book**: a migration gives the events a programme
  and a time zone, the photos the date they were taken, and adds a table for
  the photo books. Nothing changes for existing events until the hosts write
  a programme. Take a backup first, as usual.
- The **printable album** (`GET /api/admin/events/:id/album`) is replaced by
  the photo book, which does all it did and more. A script that called the
  old address gets `404`: use `POST /api/admin/events/:id/books`.
- Photos sent before this version are measured for exposure in the
  background, a few at a time; **Analyse existing photos** under **To
  review** does an event at once.
- The nudity check takes about 150 MB of memory while it runs, only on
  events that use it; set `NUDITY_DETECTION=false` on a device short of
  memory.
- New guest sessions are limited wherever one is made: 60 a minute per
  address behind `TRUST_PROXY`, 1,000 per event. A guest can change their
  name 20 times a minute.

### Added

- **Find my photos.** A guest takes a selfie and sees the shared album's
  photos they appear in. Faces are biometric data, so it is off unless the
  server allows it (`FACE_SEARCH=true`) and the hosts turn it on for an event.
  Before it turns on, the hosts read what they take on (informing their
  guests, relying on their explicit consent) and tick a box saying so; the
  section then gives them an information text to share, in five languages.
  - **Guests.** A consent box they tick themselves, never in advance, comes
    before the selfie. Saying no changes nothing else.
  - **Selfies.** Analysed in memory and never stored.
  - **Face data.** The faces' descriptions are kept apart from the album
    (`DATA_DIR/faces.db`), never in backups, ZIPs or the API, and deleted
    `FACE_SEARCH_KEEP_DAYS` days after the event (7 by default), when the
    hosts turn it off, or when a photo is hidden.
  - **Local.** Everything runs on the server, offline, on `amd64` and
    `arm64`, with two openly licensed models (YuNet, MIT; SFace,
    Apache 2.0); the image grows by about 25 MB.
  - **Results.** Only approved photos the guest may already see come back.
    The match is cautious, and searches are rate limited.
  - **Earlier photos.** Photos sent before the search was turned on are
    analysed only when the hosts ask. See
    [Security](docs/security.md#find-my-photos).

- **Photo library sync: send an event's photos to Immich or Nextcloud.**
  Owners set up an Immich server (address and API key) and a Nextcloud or any
  WebDAV folder (address, username, app password, folder) in
  **Settings → Data → Photo library**, each with *Test the connection*. Then,
  per event, from its *QR & sharing* tab: turn a destination on, name the
  Immich album (created, or reused when one has that name) or the Nextcloud
  folder, choose all published photos or the favorites only, with or without
  videos. New photos go on their own within a minute or so of being published
  (approved or starred later included); **Send now** catches up the rest and
  retries the failed ones. The originals are sent; pending and hidden photos
  never leave. Guestroll records what it sent to each destination, so a
  restart or a second *Send now* never makes a duplicate, and it never deletes
  anything there: a photo hidden or deleted afterwards stays in the library.
  A server away is retried after 1, 5 and 15 minutes, 1 and 6 hours; after six
  failures the photo is marked as failed and the owners get one alert a day
  per destination, by email and through webhooks subscribed to the new
  *Photos couldn't reach a photo library*. The event's card shows what was
  sent, is waiting and failed, with the last error. Servers on private
  networks are allowed (`LIBRARY_ALLOW_LAN`, on by default); the server's own
  loopback only with `LIBRARY_ALLOW_LOOPBACK=true`; link-local addresses and
  cloud metadata never. See the new [Photo library sync](docs/photo-library.md) guide and
  [Security](docs/security.md#photo-library-sync). Off for every event until
  an owner turns it on.
- **Automatic checks.** The server looks at every photo it receives, with no
  outside service: blurry photos, too dark or overexposed ones, pocket shots
  (nearly uniform frames), duplicates and bursts (grouped, with the photo to
  keep marked), and, if the hosts turn it on, possible nudity from a small
  model shipped inside the app (NSFWJS MobileNetV2, MIT, 2.6 MB, run in
  WebAssembly on amd64 and arm64; nothing is downloaded). Per event, in
  **Settings → Uploads → Automatic checks**, each check is off, flags the
  photo, or sets it aside as pending until the hosts approve it. Flagged
  photos go to a new **To review** filter, by reason, each flag with how sure
  the check is; **Keep**, **Hide** and **Keep the best** (of each group of
  duplicates; the others are hidden, never deleted) act on a selection. Photos
  set aside count as pending in the badge and the *photos to approve* alert.
  The nudity check runs in the background, one photo at a time, behind the
  uploads; photos already there are analysed with **Analyse existing
  photos**. Videos are not checked. Guests never see a flag.
- `NUDITY_DETECTION` (default `true`): `false` takes the nudity check away
  from every event.
- **Custom guest page.** A new *Guest page* tab gives an event the hosts'
  look, with a live preview on a phone in the light and the dark theme: a
  picture behind the page or above the title (with a position to keep the
  right part in view), a title font and a text font from eight open-licensed
  faces that ship with the app, their own title, subtitle, welcome message
  and button text, each optionally per language, and an invitation shown at
  the top of the page. Four styles (Elegant, Festive, Minimal, Romantic) fill
  in the fonts and the layout. It applies to the guest page, the access code
  and name screens, the shared album, gallery links and the souvenir album,
  and to the live wall if asked. Behind the page, the picture gets a veil
  computed when it's uploaded so every text keeps AA contrast in both themes.
  Pictures are stored like photos (disk or S3), re-encoded in AVIF and WebP
  at a few widths without metadata, shown to whoever has the event's link (or
  an unlocked gallery link), duplicated with the event and included in
  backups. Fonts are served by the instance, never by a font service, and
  only downloaded when a page uses them; the guest page sends no more
  JavaScript than before.
- **Live games**, in a new **Games** tab of each event, every one off until
  the hosts turn it on (events made before the update don't change):
  - **Challenge leaderboard**: guests, and tables when the event has a QR code
    per table, ranked by the challenges they answered with a published photo
    (each counts once per guest). On the live wall, and on the guests' page if
    the hosts want. Guests who gave no name are left out of the guests'
    ranking; their photos still count for their table.
  - **Photo bingo**: each guest gets their own 3 × 3 or 4 × 4 grid of the
    event's challenges, filled as their photos are published; a full line is
    a bingo, lit up once on their phone and announced on the wall, with their
    name or as "a guest".
  - **Photo of the night**: the hosts put 2 to 12 photos to the vote (their
    favorites, the most loved, or picked by hand). Guests vote once per guest
    session on their phone, the wall shows the results live, and the winner
    shows on the wall and to every guest once the hosts close the vote. Who
    voted for what is never recorded. Only guest sessions made before the
    vote opened may vote, or later ones once ten minutes old and with a photo
    sent, so a new cookie is no new ballot. Rate limited per guest, per event
    and per address (a lower per-event limit without `TRUST_PROXY`), counting
    accepted ballots only.
  - The wall gives the games a slide now and then in every layout. Every game
    counts published photos only, and can be reset without deleting a photo.
- `/api/metrics` reports `guestroll_game_ballots` and `guestroll_game_bingos`.

- **Moments**: in **Settings → Programme**, list the moments of the event
  (ceremony, cocktail, dinner, party: a name, a start and an optional end)
  and its time zone. Photos, videos and guestbook messages fall into a moment
  by when they were taken: the date the camera wrote into the photo when it
  makes sense, otherwise when it was sent (only that date is read; the rest
  of the metadata is still removed). Changing the programme sorts everything
  again at once. Then a moment filter in the **Photos** and **Guestbook**
  tabs, moment chips in the shared album, gallery links and the souvenir
  album, **One folder per moment** for the ZIP, and *Show the moment going
  on* for the live wall (off by default). Without a programme nothing shows.
- **Photo book**: a PDF ready for a print shop, from all the published
  photos, the favorites, the souvenir album, and the moments you pick. A
  cover in the event's color with a photo you choose, a title page per
  moment, the photos 1 to 4 per page in arrangements that follow their
  shapes and never crop them, names and captions, guestbook pages if you
  like. A4 or A5, portrait or landscape, or 21 × 21 cm, with an optional
  3 mm bleed; photos at about 300 dpi as printed, the typeface embedded. It
  is written on the server in the background with its progress in the
  admin, one photo at a time, so 2,000 photos fit a small server; on disk or
  in S3, downloaded or deleted from **QR & sharing**, left out of backups.

### Changed

- The **Blurry** and **Duplicates** filters of the photos are now reasons
  under **To review**, next to the new ones. Existing events flag as before
  and set nothing aside; the nudity check stays off until the hosts turn it
  on.

## [0.10.0] - 2026-12-09

### Changed

- **Anonymous statistics carry seven coarse usage fields.** Besides the
  random identifier, the version and the processor type, the daily ping now
  says `deploy` (`docker` in the official image, `other` otherwise),
  `updater` (the updater container is configured), `storage` (`local` or
  `s3`), `mail` (SMTP is configured), `sso` (single sign-on is on),
  `backups` (scheduled backups are on), each `true` or `false` where not
  stated, and `events`, the number of events only as a range: `0`, `1-5`,
  `6-20` or `21+`. Never an exact count, an address, a name, an email or
  free text. A field that can't be read is sent as its plainest value. The
  official image sets `GUESTROLL_DEPLOY=docker` for `deploy`. The System
  settings show the new body as sent, and the docs list every field.
  Because what is sent changed, the dashboard's notice shows **once more**
  to owners while sharing is on, this time also to owners who had turned it
  on themselves; never while `ANONYMOUS_STATS` decides. Opting out works as
  before.

## [0.9.0] - 2026-12-08

### Upgrading

- **The admin now signs in with an email address and a password.** Sign in
  with your account's email (any case). Nobody is locked out by the update:
  an account that has no email yet keeps signing in with its **username**,
  typed in the same field, and is asked after signing in to add one (*Later*
  puts it off for the visit, a line under the navigation stays). Once it has
  one, the username no longer signs it in. Password managers that saved your
  username need the email instead.
- **`ADMIN_EMAIL` is now also the first owner's sign-in address.** The
  account named by `ADMIN_USERNAME` (`admin` by default) gets it at startup
  while it has no email of its own, and only if no other account uses it:
  with `ADMIN_EMAIL` set, sign in with that address. It never replaces an
  address the account already has. It still is where alerts go.
- **An `ADMIN_EMAIL` that isn't an email address is now ignored**, as if
  unset: it is neither the owner's sign-in address nor where alerts go
  (alerts fall back to the address set in the admin). The server keeps
  running and logs one `[config] ADMIN_EMAIL must be an email address …`
  warning at startup. Check that line after updating.
- **Locked out?** The first owner's sign-in address is the `ADMIN_EMAIL`
  value (unless changed in the admin since), and `ADMIN_PASSWORD` resets its
  password on restart. See *Locked out of the admin* in the configuration
  guide.
- **One migration runs on its own at startup** (`0025_account_email_login`):
  account emails are trimmed and lowercased, and an address may belong to one
  account only. When several accounts shared one (in any case), nothing is
  deleted: the oldest account keeps it, the others lose it and sign in with
  their username until they add another. The startup log names each of them
  once (`[accounts] … lost it`). Addresses kept count as confirmed (you set
  them), as does the one `ADMIN_EMAIL` gives the first owner. The migration
  also adds the columns for an address waiting for confirmation and marks
  every existing account as having a password. Take a backup first, as usual.
- The `POST /api/admin/login` body is now `{ email, password }`; `username` is
  still read, as the old name of the field. Signing in with the password
  alone only works for the first owner while it has no email. Creating an
  account through the API requires `email`; `username` is optional.
  `PATCH /api/admin/me` with a new `email` now answers `{ confirming: true }`
  and keeps it as `pendingEmail` when email is set up; an owner can no longer
  change their own address through `PATCH /api/admin/accounts/:id`.
- **Anonymous statistics are ON by default after upgrading.** Once a day,
  the instance sends the project's maintainer a random identifier, the
  Guestroll version and the processor type (`amd64`, `arm64` or `other`),
  nothing else: no events, photos, guests, addresses or emails. The first one
  goes out on the scheduler's first run at or after a random moment within 30
  seconds of start, so within about a minute, and the log says so with a
  `[stats]` line. To turn them off: the **Share anonymous statistics** switch
  in **Admin → Settings → System** (remembered across restarts and upgrades),
  or `ANONYMOUS_STATS=false`, set before upgrading to send nothing at all.
  Like any setting, an invalid `ANONYMOUS_STATS` or `STATS_URL` stops the
  server at startup with a `[config]` line naming it. They need no migration.

### Added

- **Anonymous statistics**, on by default with an off switch: once a day, a
  random identifier, the Guestroll version and the processor type (`amd64`,
  `arm64` or `other`), sent to a service run by the project's maintainer,
  which keeps them with the day for 400 days and doesn't store IP addresses.
  **Admin → Settings → System** shows the exact request and turns them off
  (the identifier is deleted, and the choice is remembered); turning them on
  again makes a new identifier. The dashboard tells owners once, with **See
  the details**, **Turn off** and **OK**. `ANONYMOUS_STATS=true|false`
  decides instead of the owners (the switch is then read-only), `STATS_URL`
  points them elsewhere. Never in a public demo; off by default under
  `npm run dev`, in tests and scripts. See
  `docs/security.md#anonymous-statistics`.

### Changed

- **Email sign-in.** The sign-in page asks for an *Email address* (an email
  field that password managers fill as the username) and a password, in the
  five languages. A wrong password and an unknown address get the same
  answer, *Wrong email or password*, in the same time. Rate limits count per
  address, whatever its case or spaces.
- **Every account has its own email**, required to create, invite or edit an
  account, and refused when another account already uses it. **Settings →
  Team** shows each account's address as the one it signs in with (an account
  still without one says so), and no longer asks for a username. An
  invitation's address is the one the person signs in with: the invitation
  page shows it (read-only, saved by password managers) and only asks for a
  password. **Your account** shows the address you sign in with.
- **A new sign-in address is confirmed by email.** Changing your own address
  asks for your current password (accounts created by single sign-on, which
  have none, sign in through it again within 10 minutes instead). With email
  set up, the new address waits until the link sent to it (single use, 24
  hours) is opened, and the current address is told; a pending address signs
  nothing in, blocks no one and is never used by single sign-on. Without
  email, organizers ask an owner, who sets addresses in **Team**. The same
  goes for the prompt shown to accounts without an address.
- Two-step verification codes are labelled with the account's email in
  authenticator apps (for codes set up from now on).
- The demo signs in as `demo@example.com` / `guestroll-demo`; its address
  can't be changed.

- **The admin uses the whole screen.** The top bar and the pages are no
  longer held to a 72rem column: on a large screen they reach both edges with
  gutters that grow with the screen, and the photo grid, the souvenir album and
  the guestbook show more columns (up to 12 photos a row at 1920 px). Forms and
  settings keep a readable width. On a phone, the side margins are narrower.

### Fixed

- **The admin's top bar no longer scrolls on a phone.** The bar was a
  scrolling strip, which a phone could drag sideways or by a few pixels up
  and down. It now always fits: the three links share the width between the
  logo and the sign-out button, each a full 44 px touch target, in every
  language.

## [0.8.0] - 2026-12-08

### Upgrading

- **Number settings are now strict, and an invalid one stops the server.**
  `MAX_UPLOAD_MB`, `MAX_IMAGE_MEGAPIXELS`, `IMAGE_QUEUE_CONCURRENCY`,
  `IMAGE_QUEUE_WAITING`, `MAX_VIDEO_MB`, `MAX_VIDEO_SECONDS`, `SMTP_PORT`,
  `SCHEDULER_INTERVAL_SECONDS`, `BACKUP_KEEP` and `RATE_LIMIT_*` must be whole
  numbers written in digits. A value such as `25MB`, `25.0`, `2.5`, `1e3` or
  `0x10` used to be read silently as 25, 25, 2, 1 or 0; the server now exits at
  startup (code 1) with a `[config]` line naming the variable. So does an
  inline comment in a file passed to `docker run --env-file`, which keeps it as
  part of the value (`MAX_UPLOAD_MB=25 # bigger`); Compose's `env_file` strips
  such comments. A value of only spaces keeps the default. Check these
  variables before updating. With the one-click updater, an update that hits
  such a value is rolled back as soon as the new container exits.
- **Five migrations run on their own at startup** (`0020` to `0024`); take a
  backup first, as usual (Admin → Settings → Data). What they mean for
  existing events:
  - `0020_upload_key`: a column and an index on the photos table, so a photo
    sent twice is stored once. Photos already stored are not changed.
  - `0021_guest_reactions`: the guests' hearts. **On for every event,
    existing ones included**, but they only show where the album is shared;
    *Guests can react with a heart* in **Settings → Guests** turns them off.
  - `0022_places`: places (QR codes per table) get an order, existing ones
    keeping the order they were listed in, and guestbook messages record their
    place. Printed table codes keep working.
  - `0023_photo_captions`: the guests' captions. **Off for events created
    before the update**, so their guests see nothing new; on for new events.
    Turn *Guests can add a caption* on in **Settings → Guests** if you want
    them. Photos already stored have no caption.
  - `0024_souvenir_album`: the souvenir album. No album is made for an event
    that already ended, none ever reaches a guest before the hosts publish it,
    and *Publish and send it on its own when the event ends* is off for every
    event, new ones included. Gallery links already made stay as they were.
- **New optional variables** for web analytics: `ANALYTICS_PROVIDER`,
  `ANALYTICS_URL`, `ANALYTICS_SITE_ID` and `ANALYTICS_SCOPE` (see
  `docs/configuration.md`). Nothing is tracked until they, or the form in
  **Admin → Settings → System**, are set; when set, the variables win and the
  form is read-only. Like any setting, an invalid value stops the server at
  startup, and so does `ANALYTICS_URL`, `ANALYTICS_SITE_ID` or
  `ANALYTICS_SCOPE` set without `ANALYTICS_PROVIDER`.
- **The guest cookie changes shape.** A device set up as the photo booth of
  many events now keeps the booths of the 5 most recent events it still has
  access to; an older booth is set up again on its own the next time its link
  is opened. The cookie also remembers the table a guest scanned (one place
  per event, for the 10 most recent events). Existing cookies keep working;
  nothing to do.

### Security

- The ZIP library (archiver) moves to version 8, and its file-matching
  dependency to a release on a fixed `minimatch`: the server no longer ships
  packages with published advisories (`glob`, `minimatch`). Photo, guestbook
  and backup ZIPs are built as before, and backups made by earlier versions
  still restore.
- The owners' list of recent emails no longer shows guests' addresses (gallery
  link and souvenir album emails): `•••` instead, in SMTP errors too.

### Added

- **Guests can put a heart on photos.** When the hosts share the album, a guest
  taps ♥ on a photo, or double-taps it full size, and taps again to take it
  back. One heart per guest and photo; guests see how many a photo has and
  their own, never who gave them. Only approved photos take hearts, closing
  uploads doesn't stop them, and gallery links stay read-only.
- For the hosts: each photo's hearts on the contact sheet and in the review, a
  **Most loved** filter, and a **Most loved** card in the event's stats. A
  hidden photo's hearts stop counting until it is approved again. Favorites
  stay the hosts' own picks. The live wall can show the hearts (**Show the
  guests' hearts**, off by default).
- **Guests can add a caption to their photos**: a line under the photo
  ("Uncle Tom's speech"), 140 characters of plain text, written from the print
  that comes out of the camera (even while it waits for the network) or later
  full size, changed or removed whenever they like. Captions show in the
  shared album and on gallery links, and follow the event's moderation: with
  *Approve each photo first*, or once uploads are closed, they wait for the
  hosts under **Captions to approve**.
- For the hosts: captions on the contact sheet and in the review, with
  **Hide** (key **C**, with an Undo), **Edit** and **Remove the caption**,
  acting on the caption alone; a caption the hosts hid, removed or wrote can't
  be changed by the guest. The ZIP gets a `captions.csv`, and the live wall can
  show captions (**Show the guests' captions**, off by default).
- **QR codes per table, ready for a wedding.** Under *QR codes per table*, add
  "Table 1" to "Table N" in one go, put the places in order, rename or delete
  them, and print each place's card (the event's name, the place's name and
  its own code), all of them one per page, or every code in one ZIP for a
  print shop. See *Setting up tables* in the admin guide.
- The table a guest scanned is remembered on that phone, even when the plain
  link is reopened, and recorded on their photos, videos and guestbook
  messages; scanning another table's code moves them there. An unknown or
  deleted code opens the album as the plain link does; the photo booth's
  photos have no place.
- For the hosts: a *Place* filter with each place's count and **No place**, the
  place on each photo's tile and in the review, where each guestbook message
  was written, a *No place* line in the stats, a folder per place in the ZIP
  (optional), and the place under each photo on the live wall (**Show the
  place (table) under each photo**, off by default).
- **A souvenir album when the event ends**, in the new **Souvenir** tab: a best
  of the event made on its own at the end (or on demand), with the hosts'
  favorites first, then the guests' hearts and the sharpest shots, one photo
  per burst, spread over guests, tables and the hours of the party; 40 photos
  by default (10 to 100), and the same photos always give the same album.
  Hosts add, remove, move and pin photos, make it again (pins and removals
  stay), write a word for the guests, and publish it. Nothing reaches a guest
  before they do, unless they turn on *Publish and send it on its own when the
  event ends* (off by default).
- Publishing creates a password-protected link to these photos only and
  emails each guest who left their address one thank-you, in their language,
  with a link to delete the address; never twice to one address, and
  publishing again only writes to newcomers. Without an email server the
  emails wait and the hosts share the link themselves. The tab shows the link,
  its password, its views and how many emails went, never the addresses.
- The souvenir page: the album in the hosts' order with its captions and
  hearts, a full-screen **slideshow**, and **Download all photos** when the
  link allows it. A photo hidden later leaves it at once; revoking the link
  closes it, and the hosts can email the new link to the guests who had the
  old one.
- Guests leave their address once (marked optional) for the gallery email and
  the souvenir album, and can delete it from the email; the page asks first,
  so a mail scanner opening the link deletes nothing.
- Webhooks: *A souvenir album was published* (`souvenir_published`, with the
  number of photos and emails; never an address, the link or its password).
- **Optional web analytics for the people who run the instance**, with their
  own Matomo, Plausible or Umami, set in **Admin → Settings → System** (owners)
  or with the `ANALYTICS_*` variables. Choose which pages count: the home page
  (the default), the admin, the guests' albums and gallery links. The tracker
  only gets placeholder addresses and titles (`/e/:event`, `/g/:link`): never
  an event's name or slug, a gallery link, a query string, a name or an email.
  No cookies, and nothing on the photo booth, the live wall or the poster, for
  a browser that sends Do Not Track or Global Privacy Control, or in a public
  demo. The page's security policy names the tracker only when it is on.
  Google Analytics is not supported, on purpose: it needs a consent banner.
- The upload API takes an optional `Idempotency-Key` header (see
  `docs/api.md`).

### Changed

- **The admin now looks like the home page**: heavy, narrow titles, the
  current section as a dark pill in the top bar (icons only on a tablet),
  filters and other choices as rows of pills, and more room on wide screens.
  Settings, sign-in and invitation pages, dialogs and notices share the look.
- Dashboard: what needs attention comes first, each event marked in its own
  color with **N to approve** as a button; up to three cards for events with
  approved photos, open uploads or happening today, with their three newest photos;
  the other recent events in a table; the figures on one sheet, in the same
  order on every screen.
- Event page: the header shows the event's color and whether uploads are open;
  a selected photo gets a check mark as well as the outline; empty lists show
  what will appear there, and with no event yet the button to create one sits
  right in it.
- A pale or very dark event color keeps a visible edge on buttons, badges and
  cards.
- On a touch screen, the admin's buttons, fields, filters and pickers are at
  least 44 px tall; top-bar links shown as an icon only have a tooltip.
- On a phone, the team page, the event list and the photos tab with photos
  selected no longer scroll sideways, and a long event name fits the event
  page's title; on a tablet, the settings pages no longer scroll sideways
  either.
- The admin's pages load no more script than before, and the dashboard and
  events list a little less.

### Fixed

- **A photo sent again is no longer stored twice.** When a phone locked or lost
  its network just after sending, it could send the photo again and it
  appeared twice in the album, the admin and the counts. Each photo and video
  now carries an id from the moment it is taken; the server recognises a
  resend and answers with the photo it already has. A resend doesn't count
  against the per-guest limit or the rate limits, and isn't refused once
  uploads have closed. Uploads without the id (older pages still open,
  scripts) work as before.
- **An invalid setting now stops the server**, as the documentation says,
  instead of running on and answering `500` on every page, the health check
  included.
- **A device set up as the photo booth of many events no longer breaks its
  guest cookie**: past the 4 KB browsers accept, every join, unlock or name
  change failed. A guest name's broken characters (unpaired surrogates) are
  replaced with `�`, and a name cut at 40 characters no longer ends with half
  an emoji.
- **Email buttons stay readable in any event color**: their text takes black
  or white, whichever reads better, with a darker button for the few
  mid-tones where neither does. The emails' footer is darker too, and a
  gallery password no longer breaks across two lines on a phone.
- A guest who changes the email address they left no longer gets the emails
  still waiting for the old one.
- Dialogs with a long confirm label (French, German) no longer push **Cancel**
  out of the dialog, and the dark theme dims the page behind a dialog instead
  of lightening it.
- A ZIP or backup download cancelled halfway no longer keeps a file open on the
  server; a cancelled backup also removes its temporary copy of the database.
- A backup leaves out files that Guestroll didn't store itself (dropped in the
  uploads folder or the bucket by hand) and logs each one: the restore refused
  any archive holding one.
- Restoring a backup no longer logs `MaxListenersExceededWarning`.
- `npm ci` on Node.js 22 no longer warns about an engine mismatch
  (`EBADENGINE`) or better-sqlite3's install script.

## [0.7.0] - 2026-12-08

### Upgrading

- The home page of an instance (`/`) now presents Guestroll, with links to
  support the project. Set `HOME_PAGE=minimal` to keep the previous page, and
  `SUPPORT_LINKS=off` to remove the support links from the home page and the
  admin.
- Two migrations run at startup: an index on the activity table (a few seconds
  on an instance with hundreds of thousands of album views) and the new
  *Open the camera on arrival* setting, off on every existing event.
- Idle connections now stay open 130 seconds (`KEEP_ALIVE_TIMEOUT`). If your
  reverse proxy keeps them longer than that, raise this value above it.
- Custom capture components: the `guest.takeMedia` string is gone, replaced by
  `guest.takeVideo` (see *Changed*).

### Security

- Next.js 16.4.6 and Nodemailer 10.6.2 fix published advisories in 16.4.1 and
  10.1.1, and `cross-spawn` moves past a critical one pulled in through the ZIP
  library. Update even if you don't need the new features.

### Added

- **A home page that presents Guestroll** (`HOME_PAGE=showcase`, the
  default): the product's own screenshots in light and dark, how it works, its
  features, the privacy promise and the one-command install, leading to the
  admin. No event data is shown on it. `HOME_PAGE=minimal` keeps the previous
  page (the instance name, one line, a button to the admin); any other value
  logs a warning and shows the showcase.
- Links to support the project (Ko-fi, PayPal, GitHub Sponsors) on the
  showcase home page and in the admin, never on a guest's page, the booth, the
  gallery or the wall. `SUPPORT_LINKS=off` removes them everywhere;
  `SUPPORT_KOFI_URL`, `SUPPORT_PAYPAL_URL` and `SUPPORT_GITHUB_URL` change or
  remove each one (only those platforms' profile pages are accepted).
- The documentation website opens on a landing page with the app's
  screenshots.
- **Open the camera on arrival**, a new event setting (Settings → Uploads),
  off by default: guests who scan the QR code land on a live camera inside
  the page, with a big shutter and a front/back switch, instead of tapping to
  open the phone's camera app (browsers don't let a page open the camera app on
  its own). The browser asks once for camera access. Photos are what the 3:4
  preview showed (a selfie unmirrored, as in the phones' camera apps) and go
  through the same filters, frames, compression, limits and challenges. The phone's camera
  app still takes sharper photos (full resolution, night mode, flash): a
  **Use the camera app** button is always there, and the page falls back to it
  by itself when camera access is refused, on http, or in browsers that can't
  show a camera in a page. See the admin guide's *Camera on arrival*. The API
  takes it as `liveCamera`.
- `IMAGE_QUEUE_CONCURRENCY` (1 to 8) and `IMAGE_QUEUE_WAITING` (0 to 100) set
  how many images are processed at once and how many may wait, 3 and 12 as
  before. A larger waiting room spares a party's guests the 429 that made their
  phones send photos again; keep its wait under the reverse proxy's read timeout.
- An eye button on every password field shows or hides what was typed, so a
  long password can be checked on a phone. Sending the form hides it again.
- Ways to support the project in the admin, kept discreet: a footer line on
  every admin page, a **Support the project** section under Settings → System,
  and, for owners only, one small card at the end of the page once an event is
  over with at least 20 visible photos and no photo waits for approval (on
  that event's QR & sharing tab, and on the dashboard when nothing needs
  attention). **Later** hides the card for 14 days, **Don't show again** for
  good. Never while an event runs, in demo mode, in a dialog, while photos wait
  for approval, on the live wall or on any guest page. `SUPPORT_LINKS=off` removes
  it all, as on the home page.

### Changed

- On events that take videos, the shutter takes photos and a new **Record a
  video** button films. On iPhone, switching between photo and video now goes
  through these two buttons instead of the camera's own mode switch; on a
  computer, the shutter's file chooser shows photos only. The library button
  still takes both.
- Custom capture components: `useFileInput` takes `accept: "photos" | "videos"
  | "media"` (`video: true` still means `"media"`), and `CaptureLink`,
  `FileKind` and `FileInputOptions` are exported. The `guest.takeMedia` string
  is gone, replaced by `guest.takeVideo`: a component that used it must switch.
- Admin: deleting photos, messages, an event, a backup or an account, rotating
  the guest link, ending the event and revoking links now ask in one dialog
  that names the consequence, instead of a second click or a browser prompt.
  Results of actions appear as a notice, with Undo after hiding visible photos
  or changing favorites.
- Admin: selects show a chevron, filters work with the arrow keys, and the
  team page's event list can be searched.
- Admin: the photos tab shows how many photos each filter holds, selects a
  range with shift-click and a whole filter beyond the loaded page, and opens a
  full-size review with keyboard shortcuts (approve, hide, favorite, delete,
  next). Each photo is announced with who sent it, when and its state. On a
  phone, the selection bar fits on one line, and a button on each photo opens
  the review. Results of actions show inside the review, where Undo works.
  Event settings stay disabled, saying they're loading, until the form can
  take what's typed.
- Admin: an event's tabs load only their own code. The photos and settings
  tabs no longer download the chart library and the QR encoder (278 KB of
  JavaScript, gzip, down to 160 KB), and only the active tab computes its data.
  Tabs keep the scroll position and show when the next one is loading; admin
  pages show their shape while they load, and an error keeps the menu with a
  "Try again".
- Admin: the stats chart of an event runs from its first upload to its last,
  per hour up to 72 hours and per day beyond, instead of every hour since the
  event was created. Months of album views made the stats page grow without
  bound (300 KB of HTML at 300,000 views, now 77 KB).
- Admin: the dashboard starts with what needs attention (photos to approve,
  uploads closing within a day, events today), each linking to the place to
  act. The pending figure and the pending badges of the event list open the
  photos waiting.
- Admin: the dashboard and `/api/admin/stats` answer in under 40 ms at 300,000
  activity rows (185 ms and 173 ms before): one pass for the totals, a
  series grouped on a new time index, and activity figures across events kept
  30 seconds. The migration adds an index on `activity (created_at, type)`.
- Admin: settings pages arrive with their data (backups, cloud, mail,
  webhooks, two-step verification, updates, team) instead of loading it after
  the page, so nothing pops in or shifts. The data page no longer lists the
  whole storage on each visit: it shows an estimate from the database. The
  share tab's gallery links and cloud exports come with the tab.
- Admin: the last automatic backup says "Succeeded" or "Failed" instead of
  borrowing the mail queue's words.
- The standalone build no longer copies the whole project (83 MB down to 71
  MB): a runtime file access in the backup scheduler made the bundler trace
  every file.
- Admin: on phones, the top bar's icon-only links and the sign-out button
  keep their names for screen readers.
- Admin: the QR & sharing tab is grouped in four sections that follow the
  event (invite guests, during, after, careful), with an outline beside it and
  a *Jump to* picker on phones and tablets. It has one main button per section,
  a new card to download every photo as a ZIP, and the QR designer's button
  reads *Save design*, then *Design saved*. *Generate a new link* sits alone in
  *Careful*, away from the poster. Once the event has ended, *After the event*
  comes first from the next visit on; ending it from the tab leaves the
  sections in place, with the result and the gallery password in view and
  focused. On phones and tablets the QR designer's controls fold behind
  *Customize the design*, the code and its PNG and SVG downloads staying in
  sight, and short choices (dot and corner shapes, the wall's layout, the
  album's) wrap their labels instead of scrolling them out of sight.
- Admin: the ZIP, the printable album and the backup say they're preparing
  until the file starts, can't be started twice by a double click, and show
  why when the server refuses (no photos yet, another album being made, a
  session that ended), without saving an error file in Downloads. With no
  answer after 45 seconds (the backup: 10 minutes), the button frees itself
  and suggests trying again. The download routes take an optional `dl`
  parameter for this (see `docs/api.md`).
- Admin: event settings explain a refused value in the host's language (they
  showed the API's English sentence in every language), checked before
  sending; the first field to fix takes the focus, and the save bar counts
  the fields left (*2 fields need attention*). On phones, a *Jump to* picker
  reaches every section of the form.
- Admin: leaving a form with unsaved changes asks first (*Leave without
  saving?*, **Stay** or **Discard changes**): event settings, the QR design,
  account, mail, webhooks, cloud, backup schedule, team and gallery link forms,
  through another tab, the top bar, the settings menu or signing out. Only
  closing the browser tab was caught before, and only on event settings.
- Admin: on a phone, an event's tabs bring the current one into view and fade
  at an edge with more tabs behind it; tabs show the keyboard focus, and the
  pending badge reads "405 pending" to screen readers instead of a bare
  number. A switch is named by its label alone, its hint read as its
  description. The settings menu's attention dot on phones is read out, counts
  in the photos tab follow the admin's language instead of the browser's, and
  the alert address placeholder is translated.

### Fixed

- The Docker image ships `public/` (icons, manifest, screenshots)
  explicitly. It was only there because the build copied the whole project.
- Admin: an event's settings tab no longer grows wider than a 320 px phone in
  French or German: the delete button's long label now wraps. Settings pages no
  longer grow sideways on phones, and the QR designer, live wall and slideshow
  controls stay inside their cards in every language.
- Challenges are no longer cut off on phones: the row of challenges (and of
  filters, and the challenge picker of a shared album) now leaves room for the
  chips' outline and keyboard focus, which were clipped at the top, and fades
  at the screen edges to show it scrolls. A long challenge wraps to two lines
  instead of making a chip wider than the screen. The chips are 44 px tall,
  easier to tap, and the row works with the arrow keys in one Tab stop.
- A long challenge picked on the camera no longer runs into the shutter: the
  shutter moves down to make room.
- No more `502` from the reverse proxy under bursts of uploads: idle
  connections now stay open 130 seconds (`KEEP_ALIVE_TIMEOUT`), longer than
  nginx, Traefik and Caddy keep them, instead of Node.js's 5 seconds.
- No more `500` on uploads to an S3 bucket while the server is busy resizing
  photos: each of the bucket's addresses now gets 5 seconds to connect instead
  of Node's 250 ms (500 ms on newer Node versions). This applies to every
  outgoing connection. `NODE_OPTIONS=--network-family-autoselection-attempt-timeout=…`
  still sets another value.
- Chrome for Android opens the camera on events that take videos: it showed
  the photo library instead, with no camera, and never asked for camera
  access. Chrome 132 or later is needed for the **Record a video** button;
  older Chromium-based browsers may still show the library there.
- Admin: "Load more" in the photos and guestbook tabs reaches every item.
  Photos uploaded in the same millisecond (parallel uploads, the photographer
  import) were skipped at page boundaries. The admin API adds `nextCursorId`.
- Admin: bulk actions on more than 500 photos or messages go through in full,
  and the result says how many changed, or where it stopped. A list that fails
  to load says so, with a retry, instead of showing "No photos here.".
- Admin: failures are no longer silent. Deleting an event that the server
  refused no longer leaves the page as if it worked, and "Copied" only shows
  when the clipboard accepted the text.

## [0.6.2] - 2026-10-22

### Added

- German (`de`): the guest page, the admin and the emails.

## [0.6.1] - 2026-10-17

### Security

- A video's length is measured from what actually plays, not from the length
  its header announces: an edited header could slip a video of several
  minutes past `MAX_VIDEO_SECONDS`.
- The limit of 4 videos received at once holds for the whole server, however
  many times its code is loaded.

## [0.6.0] - 2026-10-17

### Added

- Videos, per event and off by default: guests film or pick short clips
  (`MAX_VIDEO_SECONDS`, 60 s by default, and `MAX_VIDEO_MB`, 200 MB), kept as
  filmed. The phone draws the poster frame and checks the length before
  sending; the server checks the container and the length again, and streams
  the video to disk instead of memory. Videos play in the album, the shared
  album and gallery links, muted on the wall, and go in the ZIP and the cloud
  export with their own extension. With moderation on, a pending video is
  approved once the host has watched it: its poster comes from the guest's
  phone and may not match.
- Photos still waiting to be sent are kept in the guest's browser: a phone
  locked, an app switched or a tab closed mid-upload sends them on the next
  visit, from the table they were taken at, instead of losing them.

### Upgrading

- If your events will accept videos, raise your reverse proxy's body size
  limit above `MAX_VIDEO_MB` (200 MB by default).

## [0.5.0] - 2026-10-15

### Added

- Shared album, per event and off by default: guests can also see the others'
  approved photos, during and after the event or only once it is over. Never
  pending or hidden photos, never the others' originals.
- QR codes per table or place: each with the event's design and the place's
  name, photos sent after scanning one are tagged with it, with a filter in the
  Photos tab and a count per place in Stats.
- Photo booth: a link for a tablet on a stand, with the live camera full
  screen, a countdown and the event's frame; the photo goes straight into the
  album. Revocable, no per-guest limit.
- Blurry photos and duplicates are spotted on the server from the pixels (no
  outside service) and shown as filters in moderation; photos already in the
  album are analysed in the background.
- Invite co-organizers by email: a single-use link, valid 7 days, where they
  pick their own username and password; revocable, and shown to copy when
  email isn't set up.
- Printable album: a PDF with a cover and the photos (or the favorites), 1, 2
  or 4 per A4 page with credits, from the originals for one per page.
- Cloud export over WebDAV (Nextcloud, ownCloud, Synology, kDrive…): one
  folder per event, sent in the background with its progress, by hand or
  automatically when the event ends.
- Single sign-on with any OpenID Connect provider (Authentik, Authelia,
  Keycloak…): `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`.
- Prometheus metrics at `/api/metrics`, behind `METRICS_TOKEN`.

### Changed

- An event's settings tab: an outline that follows the page, what each section
  is for, the frame picked from previews, the save bar only when something
  changed (with *Discard*, and a warning before leaving), and duplicating and
  deleting laid out like the rest.

### Fixed

- The live wall's mosaic and grid showed photos cropped to a square (frames
  and edges cut off): they are now shown whole, over a blurred copy that fills
  the tile.

## [0.4.0] - 2026-10-15

### Upgrading

- Webhooks to an address on your own network (ntfy, Home Assistant) now need
  `WEBHOOK_ALLOW_PRIVATE=true`.
- An SMTP server with a user and no TLS at all now needs
  `SMTP_ALLOW_PLAIN=true`.

### Added

- Guests can delete their own photos, from the photo itself, at any time.
- The documentation website: every release's docs with a version switcher and
  search, and the wiki generated from the same files.

- Two-step verification (authenticator app codes) for admin accounts, with
  recovery codes; owners can reset it for a lost phone.

- Scheduled backups (node-cron) to a folder or an S3 bucket, with rotation,
  a list to download or restore from, and an alert when one fails.

- Update notifications: the admin shows new releases with their notes; owners
  get an email and a webhook once per version.
- One-click updates from the admin with the optional updater container: a
  backup, the new image, a health check, automatic rollback, and an update
  history listing the migrations each update applied.

- Demo mode (`DEMO_MODE=true`): seeded events, a shared account, a nightly
  reset, nothing sent out. `docker-compose.demo.yml` runs one.

### Changed

- Settings are split into five areas (account, team, notifications, data,
  system), each a page of its own; the list says which area needs attention:
  two-step verification off, no automatic backups, no email server, an update
  waiting.
- The language picker lists each language under its own name with its name in
  the current language beside it ("Italiano, italien"), works from the
  keyboard, and opens upwards near the bottom of the screen. The event form's
  default language reads the same way.
- The events list is paged (20 per page) with a search that filters as you
  type; photo counts are only computed for the events on screen, so the
  dashboard and the list stay fast with hundreds of events.
  `GET /api/admin/events` takes `page`, `perPage` and `q`.

### Security

- A HEIC photo is refused above `MAX_IMAGE_MEGAPIXELS` before it is decoded: a
  small crafted file could declare a huge image and exhaust the server's memory.
  HEIC is decoded straight into sharp, without a JPEG round trip.
- Guest uploads and guestbook messages are also limited per event and per
  address, uploads being received share a memory budget counted in bytes,
  at most 3 images are decoded at once with 12 waiting (guests' phones retry
  on their own) and uploads stop when the disk has less than
  512 MB free: a script dropping its cookie was a new guest with a fresh
  budget every time.
- Wrong access codes, gallery passwords and admin passwords are counted before
  they are checked, so parallel guesses can't slip past the limits; a
  successful sign-in no longer clears the limit for other accounts.
- Webhooks can't reach private, loopback or link-local addresses, however
  they are written and whatever a name resolves to at connection time, unless
  `WEBHOOK_ALLOW_PRIVATE=true`.
- The saved SMTP password is dropped when the server or account changes, and
  the login is only sent over TLS (`SMTP_ALLOW_PLAIN=true` for a local relay).
- An owner's own password changes only from their account page, with the
  current one.
- A demo instance sends no email or webhook, whatever triggers it.
- `Strict-Transport-Security` when `PUBLIC_URL` is `https://`.
- Account email addresses are checked with a bounded pattern: the previous one
  could be made to backtrack for minutes.
- Every page carries a nonce-based Content-Security-Policy.
- Photo compression no longer loads a worker script from a CDN: guests'
  browsers never contact a third party.

## [0.3.0] - 2026-10-15

### Added

- **Several admin accounts.** Owners run the instance; organizers only see the
  events assigned to them and can't delete them. Accounts get a generated
  password, shown once.
- **S3-compatible storage** for photos, logos and voice notes (AWS, R2, B2,
  Garage, RustFS…), next to the local folder.
- **Favorites**: star photos, download the favorites as a ZIP, share a gallery
  link limited to them.
- **Photo challenges** guests pick before shooting, with their progress and
  per-challenge stats.
- **Guestbook**: written messages and voice notes for the hosts, moderated,
  exported as a ZIP.
- **Live wall layouts**: one print, a mosaic or a grid, with names, challenges,
  guestbook messages and the QR code in a corner.
- **Duplicate an event** with its settings, look, logo and organizers.
- **Import the photographer's photos** at full quality.
- **Webhooks**: alerts to ntfy, Discord, Slack or a signed JSON endpoint.
- **Backup and restore** from the admin, and automatic deletion of ended events
  after a chosen delay.
- **Frames and filters** drawn on the phone before sending.
- **Slideshow video**: an MP4 of the album, made in the browser.

### Fixed

- Emails and webhooks queued in the same second kept no order.

### Security

- Guest text reaching Slack and Discord notices is escaped: no mentions or
  disguised links.

### Upgrading

- Sign-in now asks for a username. Your existing password becomes the `admin`
  account (or `ADMIN_USERNAME`); signing in with the password alone still works.
- Events, photos and settings are kept; new tables are created at startup.

## [0.2.0] - 2026-10-15

### Added

- **Email** through your SMTP server, set by environment variables or in the
  admin with an encrypted password and a test button.
- **Admin alerts**: photos waiting for approval, an event's summary, failed
  sign-ins, disk almost full.
- **End of the event**: guests who left their address get a gallery link; you
  get a summary. On schedule or with *End the event now*.
- **Gallery links** protected by a password, with an expiry and a downloads
  switch.

### Upgrading

- Events that had already closed are marked as ended, so no end-of-event email
  goes out for past parties.
- New optional variables: `SMTP_*`, `ADMIN_EMAIL`, `SCHEDULER_INTERVAL_SECONDS`.

## [0.1.1] - 2026-10-15

Tagged but never published as an image (its release build stalled and was
cancelled): these changes reached Docker Hub and GHCR with 0.2.0.

### Added

- An install kit (`docker-compose.yml` and `.env.example`) attached to every
  release.

### Security

- The image drops the system font packages and their expat vulnerabilities:
  no known CVE left in the image.

## [0.1.0] - 2026-10-15

First release.

- Guests scan a QR code, the camera opens, photos upload over weak connections
  and only their author sees them.
- Admin: events, moderation, ZIP download, stats, a live wall, a printable
  table card.
- QR code designer with scan-tested presets, logo and caption.
- English, French, Italian and Spanish; light and dark themes.
- One multi-arch Docker image with a `/data` volume.

[Unreleased]: https://github.com/achedon12/guestroll/compare/v1.0.1...develop
[1.0.1]: https://github.com/achedon12/guestroll/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/achedon12/guestroll/compare/v0.11.0...v1.0.0
[0.11.0]: https://github.com/achedon12/guestroll/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/achedon12/guestroll/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/achedon12/guestroll/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/achedon12/guestroll/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/achedon12/guestroll/compare/v0.6.2...v0.7.0
[0.6.2]: https://github.com/achedon12/guestroll/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/achedon12/guestroll/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/achedon12/guestroll/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/achedon12/guestroll/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/achedon12/guestroll/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/achedon12/guestroll/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/achedon12/guestroll/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/achedon12/guestroll/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/achedon12/guestroll/releases/tag/v0.1.0
