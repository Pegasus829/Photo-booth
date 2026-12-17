# Configuration

Guestroll is configured with environment variables only. Every variable is
optional: an empty instance starts with safe defaults. A complete template is in
[`.env.example`](../.env.example).

Invalid values stop the server at startup (exit code 1, with a `[config]` line
naming the variable) instead of running with a silent fallback; `HOME_PAGE`
and `ADMIN_EMAIL` are the two exceptions, which only log a warning. Numbers are
whole numbers written in digits (`25`, ` 25 `): `25MB`, `25.0`, `2.5`, `1e3`
or `0x10` are invalid, not read as 25, 25, 2, 1 or 0. An empty value keeps the
default. Switches (`TRUST_PROXY`, `FACE_SEARCH`…) take `true`/`false`,
`1`/`0`, `yes`/`no` or `on`/`off`, in any case: anything else (`ture`,
`enabled`) stops the server too. With `docker run --env-file`, keep comments on their own line:
`MAX_UPLOAD_MB=25 # bigger` passes the comment as part of the value.

## Docker and network

These are read by the container or by `docker-compose.yml`, not by the app itself.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the server listens on inside the container (or on the machine without Docker). The health check follows it. |
| `HOSTNAME` | `0.0.0.0` | Interface the server binds to inside the container. |
| `HOST_PORT` | `3000` | Compose only: port published on the host. |
| `HOST_BIND` | `0.0.0.0` | Compose only: host interface to publish on. `127.0.0.1` keeps Guestroll reachable only through a local reverse proxy. |
| `DATA_PATH` | `guestroll-data` | Compose only: named volume or host path mounted on `/data`. |
| `PUID` / `PGID` | `1001` | User and group that own the data folder and run the server. Match your host user for bind mounts. |
| `KEEP_ALIVE_TIMEOUT` | `130000` | Milliseconds an idle connection stays open, read by Next's `server.js`. Keep it above your reverse proxy's idle timeout, or it answers `502` now and then (see [Deployment](deployment.md#https-and-reverse-proxies)). Empty, `0`, negative or non-numeric values fall back to Node.js's 5 seconds. |
| `TZ` | `UTC` | Time zone of the stats (hourly and daily buckets), of scheduled backups and of the demo's reset, and the default of events' programmes, e.g. `Europe/Paris`. |
| `GUESTROLL_IMAGE` | `ghcr.io/achedon12/guestroll:1` | Compose only: image to run. `:1` follows every 1.x release (nothing that breaks, see [Stability](stability.md#docker-image)); `:1.0.0` pins one; `:latest` also moves to the next major version. |
| `CONTAINER_NAME` | `guestroll` | Compose only: lets you run several instances side by side. |

## Instance

| Variable | Default | Description |
|---|---|---|
| `APP_NAME` | `Guestroll` | Shown in page titles, the admin header and social cards. |
| `PUBLIC_URL` | *(request host)* | Public origin encoded in QR codes, social cards and links in emails, e.g. `https://photos.example.com`. **Set it in production**: behind a proxy, the request host may be an internal name, and without it emails use the address an admin last signed in from (see [Emails](#email)). A production server started without it says so in its log, and Admin → Settings → System shows a reminder to owners. |
| `DATA_DIR` | `./data` (`/data` in Docker) | Where the SQLite database and photos live. |

## Home page

What the instance's root URL shows. Guests never land there: their QR code
opens `/e/…`. Neither version reads the database, so no event, name or count
of the instance ever shows on it.

| Variable | Default | Description |
|---|---|---|
| `HOME_PAGE` | `showcase` | `showcase` presents Guestroll with screenshots, how it works, its features and the install command, and leads to `/admin`. `minimal` shows only the instance name, one line and a button to the admin. Any other value logs a warning and shows `showcase`: a typo here doesn't stop the server. |
| `SUPPORT_LINKS` | `on` | Links to support the Guestroll project (Ko-fi, PayPal, GitHub Sponsors): on the showcase home page (a block near the end and one link in the footer) and in the admin (see [below](#support-links-in-the-admin)). Never on a guest's page, the booth, the gallery or the wall. `off` removes them everywhere, admin included. |
| `SUPPORT_KOFI_URL` | `https://ko-fi.com/achedon12` | The Ko-fi page linked. Empty removes this link. |
| `SUPPORT_PAYPAL_URL` | `https://www.paypal.me/achedon12` | The PayPal page linked (`paypal.me/<name>` or `www.paypal.com/paypalme/<name>`). Empty removes this link. |
| `SUPPORT_GITHUB_URL` | `https://github.com/sponsors/achedon12` | The GitHub Sponsors page linked (`github.com/sponsors/…` only). Empty removes this link. |

A support URL is only used when it is the `https` address of an account page:
`ko-fi.com/<name>`, `paypal.me/<name>` (or `www.paypal.me`),
`www.paypal.com/paypalme/<name>`, `github.com/sponsors/<name>`, without a user
name, password, port, query or fragment. Anything else (`http:`, `javascript:`,
another site, another page of these sites) is ignored and that link disappears.
This catches typos; it is not a protection against whoever can change the
server's environment. The links are plain: nothing from these platforms loads
with the page.

### Support links in the admin

The same links, read from the same variables, show in the admin in three
places, and nowhere else:

- a quiet footer line under every page of the admin, for owners and
  organizers alike;
- a **Support the project** section under *Settings → System* (owners);
- one card, at most one per page, at the end of the page, for owners only,
  once an event is over with at least 20 visible photos and no photo waits
  for approval anywhere on the instance (ended events included): on that
  event's *QR & sharing* tab, and on the dashboard when it is one of the
  recent events and nothing needs attention. An event still running never
  brings it, however many photos it has. **Later** hides it for 14 days,
  **Don't show again** for good; both are remembered by the browser (local
  storage, in every tab at once), and a browser that refuses local storage
  never shows it.

Never in demo mode (`DEMO_MODE`: the data is seeded and a visitor has not used
anything yet), never to organizers (the owner let them in for their party),
never in a dialog, while photos wait for approval, on the live wall, the
poster or the sign-in page. Nothing is counted or tracked, and nothing loads
from the platforms. `SUPPORT_LINKS=off` removes all of it.

## Languages

Guestroll speaks English (`en`), French (`fr`), Italian (`it`), Spanish (`es`) and German (`de`).
Each visitor gets, in this order:

1. the language they picked with the language menu (kept in their browser);
2. the album's language, if the hosts set one in the event settings;
3. their browser's language, if supported and `DETECT_BROWSER_LOCALE` is on;
4. `DEFAULT_LOCALE`.

| Variable | Default | Description |
|---|---|---|
| `DEFAULT_LOCALE` | `en` | Language used when nothing more specific applies. |
| `DETECT_BROWSER_LOCALE` | `true` | `false` skips step 3: everyone without a choice gets the album's language or `DEFAULT_LOCALE`. |

## Security

| Variable | Default | Description |
|---|---|---|
| `ADMIN_USERNAME` | `admin` | Internal name of the owner account created on first start: the one `ADMIN_PASSWORD` and `ADMIN_EMAIL` apply to. People sign in with an email; this account signs in with its username only while it has no email (see below). |
| `ADMIN_PASSWORD` | *(generated)* | Password of that owner account. When set, it wins on every start (and the account stays an owner): it is the way back in if every other password is lost. When empty, a password is generated on first start and printed once in the logs; change it in **Admin → Settings**. Other accounts are created from the admin. |
| `ADMIN_EMAIL` | *(none)* | Also the sign-in address of that owner account while it has none of its own (see below). A value that isn't an email address is ignored, as if unset (for sign-in and for alerts), with a `[config]` warning at start; the server keeps running. |
| `SESSION_SECRET` | *(generated)* | Key that signs and encrypts cookies, 32+ characters. When empty, one is generated and stored in `DATA_DIR/.session-secret`. Changing it signs everyone out. |
| `TRUST_PROXY` | `false` | Read the client IP from `X-Forwarded-For` and the host from `X-Forwarded-Host`. Turn it on **only** behind a reverse proxy you control, or rate limits can be dodged with a forged header. Behind one, do turn it on: without it every guest looks like the same address, and limits per address (uploads, the photo-of-the-night vote, new guest sessions) fall back to looser limits per event. |
| `SECURE_COOKIES` | `true` in production | Cookies only travel over HTTPS. Set to `false` only to test over plain HTTP on a local network. |
| `WEBHOOK_ALLOW_PRIVATE` | `false` | Let webhooks reach private, loopback and link-local addresses (a self-hosted ntfy or Home Assistant on your network). Off, a webhook to such an address fails with a message saying so: an owner's webhook can't probe the server's own network or cloud metadata. |
| `CLOUD_ALLOW_PRIVATE` | `false` | Let the cloud export reach a WebDAV server on your own network (a Nextcloud at home). Off, such an address is refused, like for webhooks. The [photo library sync](photo-library.md) has its own two settings, below. |
| `LIBRARY_ALLOW_LAN` | `true` | Let the [photo library sync](photo-library.md) reach private networks: `10/8`, `172.16/12` (a Docker network), `192.168/16`, `100.64/10`, `fc00::/7`, where an Immich or a Nextcloud usually runs. `false` limits it to public addresses. |
| `LIBRARY_ALLOW_LOOPBACK` | `false` | Also let it reach the machine Guestroll runs on (`127.0.0.1`, `::1`): for an Immich on the same host with `network_mode: host`. Link-local addresses (`169.254/16`, `fe80::/10`, cloud metadata) and reserved ranges stay refused whatever these say. See [Security](security.md#photo-library-sync). |

`WEBHOOK_ALLOW_PRIVATE` and `CLOUD_ALLOW_PRIVATE` open every private address
at once, for features that send to an address an owner types in; the library
sync has two finer switches, with the LAN on by default, because that is where
its servers usually run. The names differ on purpose and are kept (see
[Stability](stability.md#environment-variables)).

### Signing in

The admin signs in with an **email address and a password**. Every account
has its own address, one account per address (compared without case), set
when the account is created or invited, and changed from **Settings → Your
account** (the current password is asked and, with email set up, the new
address only counts once the link sent to it is opened) or by an owner in
**Team**.

The owner account created on first start (`ADMIN_USERNAME`) gets `ADMIN_EMAIL`
as its sign-in address: on first start, and on any later start while it has no
address yet (an upgraded install). `ADMIN_EMAIL` never replaces an address the
account already has, and is skipped, with a line in the logs, when another
account already signs in with it. Without `ADMIN_EMAIL`, that owner signs in
with its username until it adds an address, which the admin asks for.

`ADMIN_EMAIL` keeps its other role, the address alerts and summaries go to.
One variable on purpose: on almost every install the owner and the alerts
recipient are the same person. To sign in with another address than the
alerts one, set yours in **Settings → Your account**: the variable no longer
touches it.

Accounts made before sign-in moved to the email (Guestroll 0.8 and older) keep
signing in with their **username**, typed in the same field, as long as they
have no email: nobody is locked out by the upgrade. After signing in, they are
asked to add one (it can wait); once added, the username no longer signs in.

### Locked out of the admin

- **Which address?** The first owner's sign-in address is the value of
  `ADMIN_EMAIL` (unless it was changed in **Settings → Your account** since).
  Once that account has an email, its username (`admin`) no longer signs in:
  use the address.
- **Which password?** Set `ADMIN_PASSWORD` and restart: it becomes that
  account's password on every start, and the account stays an owner.
- Two-step verification lost too? Sign in with a recovery code, or have
  another owner reset it in **Team**.

## Metrics

| Variable | Default | Description |
|---|---|---|
| `METRICS_TOKEN` | | Turns on `/api/metrics` for Prometheus, behind `Authorization: Bearer <token>` (16 characters or more). Without it, or with a wrong token, the endpoint answers `404`. |

A scrape job:

```yaml
scrape_configs:
  - job_name: guestroll
    scheme: https
    metrics_path: /api/metrics
    authorization:
      credentials: <METRICS_TOKEN>
    static_configs:
      - targets: ["photos.example.com"]
```

It reports events (total, open), photos by status and their size, guests,
guestbook messages, photo-of-the-night ballots and bingos, the email, webhook and cloud export queues, the photos'
disk, the last scheduled backup, the version, memory and uptime. Nothing that
names an event or a person.

## Analytics

Off by default: until you turn it on, pages load nothing from another site.
To count visits with your own **Matomo**, **Plausible** or **Umami** (all
self-hostable and cookieless), set these variables, or let an owner set the
same in **Admin → Settings → System**. When `ANALYTICS_PROVIDER` is set
(`none` included), the environment wins and the admin form is read-only.

| Variable | Default | Description |
|---|---|---|
| `ANALYTICS_PROVIDER` | *(none)* | `matomo`, `plausible`, `umami`, or `none`. |
| `ANALYTICS_URL` | *(none)* | The tracker's base address, `https://` only, e.g. `https://stats.example.com` or `https://example.com/matomo`: not the script's address (`…/matomo.js`, `…/script.js`), no user name, password, query string or fragment. |
| `ANALYTICS_SITE_ID` | *(none)* | Matomo: the site's number (`1`). Umami: the website's ID (a UUID). Plausible: the domain the site was added with (`photos.example.com`). |
| `ANALYTICS_SCOPE` | `home` | Which pages are counted, comma-separated: `home` (the root address), `admin` (sign-in, dashboard, events, settings), `guest` (albums `/e/…` and gallery links `/g/…`). |

Like every setting (except `ADMIN_EMAIL` and `HOME_PAGE`, which are ignored with a warning on purpose, see [Stability](stability.md#environment-variables)), an invalid value stops the server at startup with a
`[config]` line naming the variable; so does `ANALYTICS_URL`,
`ANALYTICS_SITE_ID` or `ANALYTICS_SCOPE` set without `ANALYTICS_PROVIDER`.
With `ANALYTICS_PROVIDER=none`, the others are still checked when set.

What the tracker receives, and what it never does, is listed in
[Security](security.md#web-analytics). In short: placeholder addresses
(`/e/:event`, `/g/:link`, `/admin/events/:id`) and titles (*Guestroll – event*),
never on the photo booth, the live wall or the poster, never for a browser
that sends Do Not Track or Global Privacy Control. In a public demo
(`DEMO_MODE`), off unless its operator sets `ANALYTICS_PROVIDER` (with
`ANALYTICS_URL` and `ANALYTICS_SITE_ID`) to count the demo's own visits: what
the shared demo account could save in the admin is ignored.

Matomo and Umami load their script from `ANALYTICS_URL`; Plausible loads
none, each page view is sent to its Events API (`/api/event`). The page's
Content-Security-Policy then names exactly that origin (`connect-src` for all
three, `script-src` too for Matomo and Umami, for browsers without
`'strict-dynamic'`), and nothing else changes. A change saved in the admin
applies to the pages opened after it.

Google Analytics is intentionally not supported: it sets cookies and sends
visitors' data to a third party, which needs a consent banner that Guestroll
doesn't show to guests.

## Single sign-on

Sign in with Authentik, Authelia, Keycloak, Google Workspace or any OpenID
Connect provider. In the provider, create a confidential client with the
redirect URL `https://<your PUBLIC_URL>/api/admin/oidc/callback` and the
scopes `openid email profile`.

| Variable | Default | Description |
|---|---|---|
| `OIDC_ISSUER` | | The provider's issuer URL, e.g. `https://auth.example.com/application/o/guestroll`. Single sign-on is on when the three first variables are set. |
| `OIDC_CLIENT_ID` | | |
| `OIDC_CLIENT_SECRET` | | |
| `OIDC_NAME` | `SSO` | What the button says: *Sign in with Authentik*. |
| `OIDC_AUTO_CREATE` | `false` | Someone the provider knows but Guestroll doesn't gets an organizer account without events (an owner then gives them some). Off, they're refused until an owner invites them. |
| `OIDC_LINK_BY_EMAIL` | `false` | A first sign-in links the organizer account with the same verified email. Only for a provider where people can't change their own email: many let them, and still call it verified. Owner accounts are never linked this way. |

Each person links their identity once, from **Settings → Your account →
Single sign-on**, signed in and typing their password again: that proves they
hold both. Changing the password unlinks it (relink it afterwards).
After that, *Sign in with …* signs them in. Password sign-in stays available.
An account with two-step verification still asks for its code after the
provider.

## Uploads

| Variable | Default | Description |
|---|---|---|
| `MAX_UPLOAD_MB` | `25` | Largest accepted photo. Phones resize before sending, so most uploads weigh 1–4 MB. Raise your reverse proxy's body limit above this. |
| `MAX_IMAGE_MEGAPIXELS` | `80` | Images above this are refused before decoding, which protects memory from "decompression bombs". |
| `IMAGE_QUEUE_CONCURRENCY` | `3` | Images decoded and re-encoded at once, from 1 to 8. Each can take a few hundred MB for a large photo, outside the upload memory budget: raise it only with memory and CPU cores to spare. |
| `IMAGE_QUEUE_WAITING` | `12` | Uploads that may wait for a processing slot, from 0 to 100. One more gets a 429 and the phone sends the photo again a few seconds later; `0` means no waiting room, so every upload past the running ones gets a 429. The last one in line waits roughly `(concurrency + waiting) / concurrency` × the time per photo (about 1.15 s for a 3200 px photo on 2 vCPU, more for large ones). Keep that well under your reverse proxy's read timeout (nginx's `proxy_read_timeout`, 60 s by default): past it the phone gets a 504, sends the photo again, and it may be stored twice. |
| `MAX_VIDEO_MB` | `200` | Largest accepted video, for events that take videos. Videos are kept as filmed, never re-encoded: a phone films about 2 MB a second in 1080p, 6 in 4K. Raise your reverse proxy's body limit above this too. |
| `MAX_VIDEO_SECONDS` | `60` | Longest accepted video. Checked on the phone before sending, and again by the server. |
| `DEFAULT_CAPTURE_MODE` | `camera` | Capture mode preselected for new events: `camera`, `picker` or `both`. |
| `NUDITY_DETECTION` | `true` | Offers the nudity check of the [automatic checks](admin-guide.md#automatic-checks) to events (each event still turns it on). The model ships inside the image and runs on the server: nothing is downloaded. `false` takes the check away from every event, for a small board short of memory (it uses about 150 MB while it runs, given back a minute after). |

## Rate limits

Per minute. Upload limits apply per guest, login limits per client IP.

| Variable | Default | Description |
|---|---|---|
| `RATE_LIMIT_UPLOADS_PER_MINUTE` | `30` | Photos one guest can send per minute. |
| `RATE_LIMIT_LOGIN_PER_MINUTE` | `5` | Admin login attempts per IP. |
| `RATE_LIMIT_UNLOCK_PER_MINUTE` | `10` | Access-code attempts per guest; three times this value is the ceiling for wrong codes on one event, across all guests. |

## Storage

Photos, logos and voice messages go to a folder under `DATA_DIR` by default.
Set `STORAGE_DRIVER=s3` to keep them in any S3-compatible bucket instead (AWS
S3, Backblaze B2, Cloudflare R2, Wasabi, Garage, RustFS, SeaweedFS…). The
SQLite database always stays in `DATA_DIR`, so keep the volume either way.

| Variable | Default | Description |
|---|---|---|
| `STORAGE_DRIVER` | `local` | `local` or `s3`. |
| `S3_ENDPOINT` | *(none)* | e.g. `https://s3.eu-west-3.amazonaws.com`, `https://<account>.r2.cloudflarestorage.com`, `http://garage:3900`. |
| `S3_REGION` | `us-east-1` | Region used to sign requests. Most self-hosted servers accept the default. |
| `S3_BUCKET` | *(none)* | The bucket must exist. Keep it **private**: Guestroll serves every file itself, after checking access. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | *(none)* | Credentials allowed to read, write, list and delete in the bucket. |
| `S3_PREFIX` | *(none)* | Folder inside the bucket, to share one bucket between instances. |
| `S3_FORCE_PATH_STYLE` | `true` | `true` sends `endpoint/bucket/key`; `false` sends `bucket.endpoint/key` (AWS virtual-hosted style). |

At startup Guestroll writes, reads back and deletes a small probe file, and
logs `[storage] S3 bucket NOT usable` with the reason if that fails. Files are
never served from the bucket directly, so photos stay private even with a
bucket on a public endpoint. To move existing photos to a bucket, make a backup
(Admin → Settings → Data), switch the driver, then restore it.

When a host name has several addresses, as S3 endpoints do, Node.js gives each
one a fraction of a second (250 ms on Node.js 22) to connect before trying the
next. A server busy resizing photos can miss that on every address, and the
upload fails with a `500`. Guestroll gives each address 5 seconds instead, for
every outgoing connection of the server, not only S3: email (SMTP), webhooks,
single sign-on, update checks and the cloud export too. To pick another value,
set it with Node's own option, which Guestroll leaves alone:
`NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000`.

## Scheduled backups

Owners set them in **Admin → Settings → Data**; these variables
set them from the environment instead (the admin then shows them read-only).
Each backup is the same ZIP as a manual one: database, every photo, logo and
voice note, and the generated session secret.

| Variable | Default | Description |
|---|---|---|
| `BACKUP_CRON` | *(none)* | Turns scheduled backups on, e.g. `0 3 * * *` (every night at 3:00, in `TZ`). Five fields. |
| `BACKUP_KEEP` | `7` | How many backups to keep; older ones are deleted after each new one. |
| `BACKUP_DIR` | `DATA_DIR/backups` | Where they go. Mount another disk here: a backup on the same disk as the photos doesn't survive that disk. |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY`, `BACKUP_S3_REGION`, `BACKUP_S3_PREFIX`, `BACKUP_S3_FORCE_PATH_STYLE` | *(none)* | Send them to an S3-compatible bucket instead of a folder (`BACKUP_S3_BUCKET` set). Use another bucket than the photos'. Large archives go up in 16 MB parts. |

A failed backup emails the owners and the instance address, and notifies
webhooks subscribed to *A scheduled backup failed*.

## Find my photos

Lets the hosts turn on a selfie search on their events: a guest takes a selfie
and sees the album's photos they appear in. Faces are biometric data, so it is
off unless you allow it here, and then off for each event until its hosts turn
it on and acknowledge their duties. Everything runs inside the server, offline,
on `amd64` and `arm64`. See [Security](security.md#find-my-photos).

| Variable | Default | Description |
|---|---|---|
| `FACE_SEARCH` | `false` | `true` shows the option in each event's settings. Always off with `DEMO_MODE`. Turning it back off deletes every face description within a minute. |
| `FACE_SEARCH_KEEP_DAYS` | `7` | Days the photos' face descriptions are kept after an event ends, from 0 to 90. Selfies are never kept. |

Analysing photos takes about 0.15 s of one core per face, in a worker thread
that holds about 220 MB of memory while it runs and stops after a minute idle.
The face descriptions live in `DATA_DIR/faces.db`, which backups leave out on
purpose.

## Demo

| Variable | Default | Description |
|---|---|---|
| `DEMO_MODE` | `false` | A public demo: seeded content, the `demo` account, nightly reset, nothing sent out. See [Deployment](deployment.md#a-public-demo). |
| `DEMO_RESET_CRON` | `0 4 * * *` | When the demo goes back to its seed, in `TZ`. |

## Updates

| Variable | Default | Description |
|---|---|---|
| `UPDATE_CHECK` | `true` | Ask GitHub every 12 hours for the latest release and tell the owners about new ones. `false` makes no outbound call. Not related to the updater below, which installs a release. |
| `UPDATER_URL` | *(none)* | Where the updater container answers, `http://updater:9900` with the bundled compose file. Turns on one-click updates. |
| `UPDATER_TOKEN` | *(none)* | A long random secret shared by the app and the updater (24+ characters). |

The updater itself reads `UPDATER_TOKEN`, `UPDATER_CONTAINER` (the container to
replace, `guestroll` by default), `UPDATER_PORT` (`9900`), `DOCKER_SOCKET`
(the Docker socket inside the updater, `/var/run/docker.sock`) and
`UPDATER_ALLOW_LOCAL_IMAGE` (`false`; `true` lets it use an image already
loaded on the host when pulling it fails, for air-gapped hosts and the
updater's own tests). These go in the updater's `environment:` in
`docker-compose.yml`, which `.env` doesn't reach (except `UPDATER_TOKEN`). See
[Deployment](deployment.md#upgrades).

## Anonymous statistics

On by default, with an off switch. The instance tells the project's
maintainer that it exists, which version it runs and on which processor, and
a few coarse usage indications, so they know how many instances there are and
how they are used: once a day, a random identifier, the version, `amd64`,
`arm64` or `other`, the deployment (`docker` or `other`), whether the updater
container is configured, the storage (`local` or `s3`), whether email, SSO and
scheduled backups are configured, and the number of events as a range (`0`,
`1-5`, `6-20` or `21+`), and nothing else (the exact request and every field
are in [Security](security.md#anonymous-statistics)). The first ping goes out
on the scheduler's first run at or after a random moment within 30 seconds of
start, so within about a minute (the same after turning it back on), and the
startup log says statistics are on with a `[stats]` line. An owner turns them off or on in **Admin → Settings → System**, where
the request is shown as sent; the dashboard tells owners once (and once
more when what is sent changes). An owner's
"off" is remembered across restarts and upgrades. When `ANONYMOUS_STATS` is
set (`true` included), the environment wins and the switch is read-only.
The default applies in production only (`NODE_ENV=production`, as in the
Docker image and `npm start`): under `npm run dev`, in tests and scripts,
statistics are off unless `ANONYMOUS_STATS=true`.

| Variable | Default | Description |
|---|---|---|
| `ANONYMOUS_STATS` | `true` *(unset: on in production, until an owner turns it off)* | `false` never shares and deletes the identifier, `true` always shares (also `1`/`0`, `yes`/`no`, `on`/`off`). |
| `STATS_URL` | `https://stats.leoderoin.fr` | Only where the statistics go (`ANONYMOUS_STATS` decides whether they do), `https://` only: no user name, password, query string or fragment. The request is a `POST` to `<STATS_URL>/v1/ping`. |

Like every setting, an invalid value stops the server at startup with a
`[config]` line naming the variable (`ANONYMOUS_STATS=yes please`,
`STATS_URL=http://…`); `STATS_URL` is checked even while sharing is off.
To send nothing at all, not even a first ping, set `ANONYMOUS_STATS=false`
before starting a new or upgraded instance.
Never in a public demo (`DEMO_MODE`), whatever the variables say. The request
is made by the server: browsers are not involved and the pages'
Content-Security-Policy doesn't change. It piggybacks on the scheduler, so
`SCHEDULER_INTERVAL_SECONDS=0` sends nothing either.

## Email

Optional. Without SMTP, everything else works and no email is ever sent.
SMTP can also be set in **Admin → Settings → Notifications**, where the password is
stored encrypted (AES-256-GCM, key derived from `SESSION_SECRET`). When
`SMTP_HOST` is set, the environment wins and the admin form is read-only.

| Variable | Default | Description |
|---|---|---|
| `SMTP_HOST` | *(none)* | SMTP server, e.g. `smtp.fastmail.com`. Setting it turns email on. |
| `SMTP_PORT` | `587` | `587` (STARTTLS) or `465` (TLS). |
| `SMTP_SECURE` | `false` | `true` for implicit TLS on port 465. |
| `SMTP_USER` / `SMTP_PASSWORD` | *(none)* | Credentials, when the server asks for them. |
| `SMTP_FROM` | `SMTP_USER` | Sender, e.g. `Guestroll <photos@example.com>`. |
| `SMTP_ALLOW_PLAIN` | `false` | With a user set, the login is only sent once the connection is encrypted (implicit TLS or STARTTLS), so nobody on the path can strip STARTTLS and read it. `true` for a relay without TLS on the same machine or a trusted network. |
| `ADMIN_EMAIL` | *(none)* | Where alerts and event summaries go. Settable in the admin when empty. Also the first owner's sign-in address while it has none (see [Signing in](#signing-in)). A value that isn't an email address is ignored, as if unset, with a `[config]` warning at start. |
| `SCHEDULER_INTERVAL_SECONDS` | `60` | How often the background worker sends queued mail, closes scheduled events and checks alerts. `0` turns it off. |

Emails wait in a queue in the database and are retried after 1, 5, 15 minutes,
1 and 6 hours, then marked failed (Admin → Settings shows them, with a retry
button). Set `PUBLIC_URL`: links in emails are built from it, since a
background job has no request to read the host from. Without it, they use
the address a signed-in admin last opened the admin from (only a plain
`http`/`https` address, never one a guest or a stranger's request sent).

