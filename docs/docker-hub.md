<p align="center">
  <img src="https://raw.githubusercontent.com/achedon12/guestroll/main/docs/assets/logo.png" alt="Guestroll" width="96" />
</p>

<h1 align="center">Guestroll</h1>

<p align="center"><strong>Every guest's photos, in one place.</strong><br />
Guests scan a QR code on the table, take photos or short videos, and everything lands in your private album.<br />
Self-hosted. No app to install, no account to create.</p>

<p align="center">
  <a href="https://demo.guestroll.leoderoin.fr"><strong>Try the demo</strong></a> |
  <a href="https://achedon12.github.io/guestroll/">Website</a> |
  <a href="https://github.com/achedon12/guestroll">GitHub</a> |
  <a href="https://achedon12.github.io/guestroll/getting-started">Documentation</a> |
  <a href="https://youtu.be/MEuvBB-wVI8">Video tour</a>
</p>

![Guest page on a phone next to the admin dashboard](https://raw.githubusercontent.com/achedon12/guestroll/main/docs/assets/screenshots/hero.png)

## Quick start

Want to look around first? The [public demo](https://demo.guestroll.leoderoin.fr) is reset every hour (sign in with `demo@example.com` / `guestroll-demo`).

```bash
docker run -d --name guestroll \
  --restart unless-stopped \
  -p 3000:3000 \
  -v guestroll-data:/data \
  -e ADMIN_EMAIL='you@example.com' \
  -e ADMIN_PASSWORD='choose-a-long-password' \
  -e PUBLIC_URL='https://photos.example.com' \
  achedon12/guestroll:1
```

Open `/admin`, sign in with that email and password, create an event and print its QR code.

> **HTTPS is required on the day.** Phone browsers only open the camera on HTTPS
> pages: put Guestroll behind a reverse proxy with a certificate (Caddy, Traefik,
> nginx: ready-made configs in the
> [deployment guide](https://achedon12.github.io/guestroll/deployment)).

No `ADMIN_PASSWORD`? One is generated on first start and printed once in
`docker logs guestroll`.

## Docker Compose

```yaml
services:
  guestroll:
    image: achedon12/guestroll:1
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:3000"   # reachable through your reverse proxy only
    environment:
      PUBLIC_URL: https://photos.example.com
      ADMIN_EMAIL: you@example.com   # what you sign in with
      ADMIN_PASSWORD: change-me-please
      TRUST_PROXY: "true"       # only behind a proxy you control
      TZ: Europe/Paris
    volumes:
      - ./data:/data
```

The repository ships a [`docker-compose.yml`](https://github.com/achedon12/guestroll/blob/main/docker-compose.yml)
driven entirely by a `.env` file.

## What it does

**For guests**: the camera opens straight from the QR code, or a live camera
inside the page when the event turns on *Open the camera on arrival*; photos
and, if the hosts allow them, short videos; frames, filters and photo
challenges; live games if the hosts turn them on (a challenge leaderboard, a
photo bingo, a "photo of the night" vote); a short caption under their photos;
a guestbook for a few words or a voice note; uploads survive a crowded room's 4G (resized on the phone, queued,
retried, resumed offline, kept on the phone until sent, and stored once even
when sent twice); they see their own photos, and the others' only if the hosts
share the album, where they can put a heart on the ones they love and, if the
server and the hosts turn it on, find the ones they appear in with a selfie
(with their consent, analysed on the server only); a page in the hosts' style
if they want one (picture, fonts, their words, the invitation); English,
French, Italian, Spanish and German; light and dark themes.

**For hosts**: an admin redesigned in the home page's style, at ease on a
phone or a tablet; as many events as you like, each with its own link, QR code,
color and logo; **a QR code per table or place**, each photo recorded with the
table it came from; several admin accounts (owners and organizers); optional
access code; moderation (publish then hide, or approve first) with a
full-screen review and keyboard shortcuts; **automatic checks** run on the
server (blurry, dark, pocket shots, duplicates, optional nudity model) that
flag photos or set them aside, never delete; favorites, and a *Most loved* view of
the guests' hearts; the photographer's shots imported
into the same album; a **live wall** for a projector; a **QR code designer**
whose presets are all scan-tested; a printable A4 table card; one-click ZIP of
the whole album, a slideshow video and a print-ready **photo book** (PDF);
**moments** from the event's programme, photos sorted by when they were
taken; stats; **gallery links** protected by a
password; **automatic emails** at the end of an event (summary for you, album
link for guests who opted in); a **souvenir album** made when the event ends,
a best of the party that the hosts review and publish to the guests with a
thank-you email; published photos copied as they arrive into your own
**Immich** album or **Nextcloud** folder; admin alerts by email or webhook.

**For whoever runs it**: one container, SQLite and a folder of files in one
volume, or photos in any S3-compatible bucket; backup and restore from the
admin; updates shown in the admin with their release notes; a home page that
presents Guestroll (or a minimal one, `HOME_PAGE=minimal`); optional,
privacy-friendly analytics with your own Matomo, Plausible or Umami (off by
default, no cookies).

| Guest page | Moderation | Live wall |
|---|---|---|
| ![Guest page](https://raw.githubusercontent.com/achedon12/guestroll/main/docs/assets/screenshots/guest-phone.png) | ![Moderation](https://raw.githubusercontent.com/achedon12/guestroll/main/docs/assets/screenshots/moderation.png) | ![Live wall](https://raw.githubusercontent.com/achedon12/guestroll/main/docs/assets/screenshots/wall.png) |

## Tags

| Tag | Meaning |
|---|---|
| `1.0.0` | An exact release, never moved: pin this in production |
| `1.0` | Newest patch of that minor: security and bug fixes only |
| `1` | Newest 1.x release: new features, nothing that breaks (see the [stability promise](https://achedon12.github.io/guestroll/stability)) |
| `latest` | Newest release, whatever its major version |
| `0`, `0.11`, `0.11.0` | The 0.x releases: `0` stays on the last one and gets no more fixes |

`1` is the tag to follow for automatic updates within the
promise; `latest` will move to `2` on the next major version.

Every tag is multi-arch: `linux/amd64` and `linux/arm64` (a Raspberry Pi 4/5
works). Images carry provenance and an SBOM. The same tags are published on
GHCR as `ghcr.io/achedon12/guestroll`.

## Configuration

Everything is an environment variable; all are optional.

| Variable | Default | |
|---|---|---|
| `PUBLIC_URL` | request host | Address encoded in QR codes, e.g. `https://photos.example.com` |
| `ADMIN_PASSWORD` | generated | Password of the first owner account (printed once in the logs when generated) |
| `PORT` | `3000` | Listening port inside the container; the health check follows it |
| `PUID` / `PGID` | `1001` | Owner of `/data`: match your host user for bind mounts |
| `TZ` | `UTC` | Time zone of the stats and scheduled backups, e.g. `Europe/Paris` |
| `DEFAULT_LOCALE` | `en` | `en`, `fr`, `it`, `es` or `de`, when the browser's language isn't supported |
| `DETECT_BROWSER_LOCALE` | `true` | `false` to always start in `DEFAULT_LOCALE` |
| `TRUST_PROXY` | `false` | `true` behind a reverse proxy you control |
| `KEEP_ALIVE_TIMEOUT` | `130000` | Milliseconds idle connections stay open; keep it above your reverse proxy's idle timeout |
| `MAX_UPLOAD_MB` | `25` | Largest accepted photo |
| `MAX_VIDEO_MB` / `MAX_VIDEO_SECONDS` | `200` / `60` | Largest and longest accepted video, for events that take them |
| `IMAGE_QUEUE_CONCURRENCY` / `IMAGE_QUEUE_WAITING` | `3` / `12` | Images processed at once, and how many may wait (keep the wait under your proxy's read timeout) |
| `HOME_PAGE` | `showcase` | `minimal` for a home page with only the instance name and a button to the admin |
| `SUPPORT_LINKS` | `on` | `off` removes the links to support the project from the home page and the admin |
| `SESSION_SECRET` | generated | 32+ characters; stored in `/data` when generated |
| `SMTP_HOST` / `SMTP_PORT` | none / `587` | Your SMTP server; turns email on (also settable in the admin) |
| `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | none | Credentials and sender |
| `ADMIN_EMAIL` | none | The first owner's sign-in address (while it has none of its own), and where alerts and event summaries go. Ignored, with a warning, when it isn't an email address |
| `ANALYTICS_PROVIDER` / `ANALYTICS_URL` / `ANALYTICS_SITE_ID` | none | Your own Matomo, Plausible or Umami (also settable in the admin); off when unset |
| `ANONYMOUS_STATS` | off | Once a day, a random id, the version, the processor type and a few coarse usage indications for the project's maintainer; off until an owner turns it on (or `true` forces it) |
| `FACE_SEARCH` / `FACE_SEARCH_KEEP_DAYS` | `false` / `7` | `true` lets hosts turn on the selfie search per event; days face data is kept after an event |
| `STORAGE_DRIVER` | `local` | `s3` to keep photos in an S3-compatible bucket (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`) |

Full reference: [Configuration](https://achedon12.github.io/guestroll/configuration).

## Volume, port, health

- **`/data`**: the SQLite database and every photo. Back it up.
- **Port `3000`** (or `PORT`): HTTP.
- **Health check**: `GET /api/health` returns `200 {"status":"ok"}`; the image
  declares it as its `HEALTHCHECK`.
- The server runs as an unprivileged user (`PUID`:`PGID`) on Alpine, with only
  the Node.js binary and the app in the image.

## Privacy

Photos are never public files: every request is checked against the guest's own
cookie, guests see each other's photos only when the hosts share the album,
and GPS and camera metadata are stripped from every photo. The selfie search
(`FACE_SEARCH`, off by default) runs on the server only, never keeps selfies,
and deletes face data a few days after each event. Videos are not re-encoded: they keep their metadata,
the phone's location included when it recorded one. Once a day, the instance
sends anonymous statistics to the project's maintainer: a random identifier,
the version, the processor type and a few coarse usage indications
(deployment, storage, which optional features are configured, a bucketed
event count), nothing else. They are off by default:
turn them on in **Admin → Settings → System**, or set `ANONYMOUS_STATS=true`.
Details: [Security](https://achedon12.github.io/guestroll/security).

## Support the project

Guestroll is free. If it made your event easier, you can support it on
[Ko-fi](https://ko-fi.com/achedon12), [PayPal](https://www.paypal.me/achedon12)
or [GitHub Sponsors](https://github.com/sponsors/achedon12).

## License

MIT. Source, issues and contributions:
[github.com/achedon12/guestroll](https://github.com/achedon12/guestroll).
