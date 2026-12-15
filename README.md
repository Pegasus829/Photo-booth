<div align="center">

<img src="docs/assets/logo.svg" alt="" width="80" height="80" />

# Guestroll

**Every guest's photos, in one place.**
Self-hosted photo sharing for weddings, parties and events.
Guests scan a QR code, their camera opens, and every picture lands in your private album.
No app to install, no account to create. Free and open source.

[![Tests](https://github.com/achedon12/guestroll/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/achedon12/guestroll/actions/workflows/tests.yml)
[![Quality](https://github.com/achedon12/guestroll/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/achedon12/guestroll/actions/workflows/quality.yml)
[![Security](https://github.com/achedon12/guestroll/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/achedon12/guestroll/actions/workflows/security.yml)
[![Release](https://img.shields.io/github/v/release/achedon12/guestroll)](https://github.com/achedon12/guestroll/releases)
[![GHCR pulls](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fachedon12%2Fguestroll%2Fbadges%2Fghcr-pulls.json&cacheSeconds=3600)](https://github.com/achedon12/guestroll/pkgs/container/guestroll)
[![Docker Hub pulls](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fhub.docker.com%2Fv2%2Frepositories%2Fachedon12%2Fguestroll%2F&query=%24.pull_count&label=Docker%20Hub%20pulls&color=blue&cacheSeconds=300)](https://hub.docker.com/r/achedon12/guestroll)
[![Image size](https://img.shields.io/docker/image-size/achedon12/guestroll/latest?label=image)](https://hub.docker.com/r/achedon12/guestroll)
[![Stars](https://img.shields.io/github/stars/achedon12/guestroll?style=flat)](https://github.com/achedon12/guestroll/stargazers)
[![Watch releases](https://img.shields.io/github/watchers/achedon12/guestroll?label=watch%20releases&style=flat)](#stay-up-to-date)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=kofi&logoColor=white)](https://ko-fi.com/achedon12)
[![PayPal](https://img.shields.io/badge/PayPal-donate-00457C?logo=paypal&logoColor=white)](https://www.paypal.me/achedon12)

[Website](https://achedon12.github.io/guestroll/) | [Quick start](#quick-start) | [Features](#features) | [Documentation](https://achedon12.github.io/guestroll/getting-started) | [Stay up to date](#stay-up-to-date)

[![Try the demo](https://img.shields.io/badge/Try_the_demo-live-ffc72c?style=for-the-badge)](https://demo.guestroll.leoderoin.fr)

Sign in with `demo@example.com` / `guestroll-demo`. The demo is public and reset every hour.

<img src="docs/assets/tour.gif" alt="A guest's phone opens the event page from the QR code, types a name, takes a photo, and the photo appears on the live wall a few seconds later" width="900" />

</div>

### Up and running in under 5 minutes

```bash
curl -fsSLo docker-compose.yml https://raw.githubusercontent.com/achedon12/guestroll/main/docker-compose.yml
curl -fsSLo .env https://raw.githubusercontent.com/achedon12/guestroll/main/.env.example
docker compose up -d
```

Open <http://localhost:3000/admin> and sign in as `admin` with the password
printed in `docker compose logs guestroll`. Before the event, set `PUBLIC_URL`,
`ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` and put it behind HTTPS: see
[Quick start](#quick-start).

---

At a wedding, a birthday or a company party, the best photos end up scattered
across a hundred phones and never get shared. Guestroll fixes that with one QR
code on each table:

1. **Scan.** The guest's phone opens a page, not an app store.
2. **Shoot.** The camera opens straight away. One tap, and the photo is sent.
3. **Done.** It's in your album, with the guest's name, ready to download as a ZIP.

You run it yourself, on your own server, with one Docker command. The photos
never leave your machine.

## Watch the tour

<a href="https://youtu.be/MEuvBB-wVI8"><img src="docs/assets/video-thumbnail.png" alt="Guestroll presentation video on YouTube, about three minutes" width="640" /></a>

Three minutes: a guest taking photos, the hosts' admin, the QR code designer, the live wall, and installing it.

## Features

**For guests**
- 📷 Camera opens directly from the QR code. iPhone and Android, no install.
- 🔁 Uploads keep going on a weak 4G connection: resized on the phone, queued, retried, resumed when back online, and kept on the phone until sent, even if the guest closes the page.
- 🎬 **Videos**, if the hosts turn them on: short clips filmed or picked from the library, kept as filmed, played in the album and on the wall.
- 🙋 Optional name prompt so the hosts know who took what.
- 🎨 **Your own guest page**, if the hosts want one: a background or header picture (always readable, the text keeps AA contrast), fonts that ship with the app, their own title, welcome and button in each language, the invitation at the top. Ready-made styles to start from; off, the page stays as it is.
- 🖼️ **Frames and filters** applied on the phone: an instant-print border with the event name, the event's color, or a logo stamp; black & white, warm, vintage, vivid.
- 📝 **Guestbook**: a few words or a voice note for the hosts, moderated, exported as a ZIP.
- 🎯 **Photo challenges**: prompts guests pick before shooting ("The dance floor", "The cake"), with their progress.
- 🎲 **Live games**, if the hosts turn them on: a challenge leaderboard (guests and tables), a photo bingo grid that fills as their photos are published, and a "photo of the night" vote, one ballot each, nobody knowing who voted for what.
- 💬 **Captions**: a short line under their own photos ("Uncle Tom's speech"), following the event's moderation.
- ❤️ **Hearts**: when the hosts share the album, guests put a heart on the photos they love. Counts only, never who gave them.
- 🤳 **Find my photos**, if the server and the hosts turn it on: a guest takes a selfie and sees the album's photos they appear in. With their explicit consent, analysed on your server only, selfies never kept, face data deleted after the event.
- 🔒 Guests see their own photos and can delete them; the hosts decide whether to share the album with everyone. The album belongs to the hosts.
- 🌍 English, French, Italian, Spanish and German, picked from the phone's language, switchable on the page.
- 🌗 Light and dark themes.

**For hosts**
- 🗂️ As many events as you want, each with its own link, QR code and accent color; duplicate one to start next year's.
- 🪑 **A QR code per table or place**: "Table 1" to "Table N" in one go, a printable card for each, and every photo and guestbook message recorded with the table it came from.
- 📥 Import the photographer's shots into the same album.
- 👥 **Several admin accounts**: owners run everything, organizers only the events you give them.
- 🔐 Optional access code per event, so a QR code shared on social media isn't enough.
- ✅ Moderation: publish right away and hide later, or approve each photo first.
- 🔎 **Automatic checks**, run on your server: blurry, too dark or overexposed photos, pocket shots, duplicates and bursts (keep the best of each group in one click), and an optional nudity check by a small built-in model. Flags for the hosts only, or photos set aside until approved; never deleted.
- ⭐ **Favorites**: star your picks for a "best of" ZIP, or a gallery link that only shows them. The guests' hearts give a **Most loved** view beside them.
- 📺 **Live wall** for a projector or TV: one print at a time, a mosaic or a grid, with names, challenges, guestbook messages and the QR code in a corner. The live games take turns with the photos: the vote's results live, the leaderboard, each bingo announced.
- 🎨 **QR code designer**: colors, dot and corner shapes, your logo in the middle, a caption. Every preset is scan-tested.
- 🖨️ Printable A4 table card, plus PNG (up to 4096 px) and SVG exports.
- 🗣️ A default language per album, for a wedding in Italy with Italian guests.
- ⏰ Uploads close on a schedule, with an optional per-guest photo limit.
- 📦 One-click ZIP of the whole album, streamed (works for albums of several GB).
- 🎬 **Slideshow video**: an MP4 of the album with transitions and your music, made in the browser, 16:9 or 9:16.
- 📖 **Photo book**: a print-ready PDF (A4, A5 or 21 × 21 cm, optional bleed) with a cover in your colors, a section per moment, 1 to 4 photos per page never cropped, at 300 dpi.
- 🕰️ **Moments**: write the programme (ceremony, cocktail, dinner, party) and photos sort themselves by when they were taken, with a filter everywhere and one ZIP folder per moment.
- 📊 Stats: uploads over time, views, downloads, storage, top photographers.
- 🔑 **Gallery links**: a private link + password to the album, for family or for guests afterwards. Expiry, view-only or downloads, revocable.
- 🎁 **Souvenir album**: a best of the party made when the event ends (your favorites, the guests' hearts, the sharpest shots, spread over guests and tables). Review it, then publish it with a password-protected link and a thank-you email to the guests.
- ✉️ **Automatic emails** through your SMTP server: when uploads close, a summary for you and the album link for guests who asked for it. You choose what goes out.
- 🏞️ **Photo library sync**: published photos copied as they arrive into your own **Immich** album or **Nextcloud** folder (servers at home work), retried when the server is away, never sent twice, never deleted there. See [Photo library sync](docs/photo-library.md).
- 🔔 Admin alerts by email or **webhook** (ntfy, Discord, Slack, signed JSON for Home Assistant): photos waiting for approval, new guestbook messages, failed sign-ins, disk almost full.

**For whoever runs the server**
- 🐳 A single container, multi-arch (`amd64`, `arm64`, so a Raspberry Pi works too).
- 🗃️ No external database: SQLite plus a folder of files in one volume, or photos in any **S3-compatible bucket** (AWS, R2, B2, Garage…).
- 🛡️ Private by design: photos are never public files, and every request is checked. See [Security](docs/security.md).
- 🧩 **Swappable capture component**: ship your own camera UI without touching the upload code. See [Customization](docs/customization.md).
- 💾 **Backup and restore** from the admin in one ZIP, and automatic deletion of ended events after a delay you choose.
- ⚙️ Configured with environment variables: port, data path, `PUID`/`PGID`, time zone, limits.
- 📈 Optional, privacy-friendly analytics with your own Matomo, Plausible or Umami: off by default, no cookies, never an event's name or a guest's details.
- 📊 Anonymous statistics for the project, on by default: once a day a random id, the version, the processor type and a few coarse usage indications (deployment, storage, which optional features are configured, a bucketed event count); `ANONYMOUS_STATS=false` or one switch in the admin turns them off. See [Security](docs/security.md#anonymous-statistics).

## Quick start

Want to look around first? The [public demo](https://demo.guestroll.leoderoin.fr) has sample events ready (sign in with `demo@example.com` / `guestroll-demo`); it is reset every hour, so don't send personal photos there.

```bash
docker run -d --name guestroll \
  -p 3000:3000 \
  -v guestroll-data:/data \
  -e ADMIN_EMAIL='you@example.com' \
  -e ADMIN_PASSWORD='choose-a-long-password' \
  -e PUBLIC_URL='https://photos.example.com' \
  ghcr.io/achedon12/guestroll:1
```

`:1` follows every 1.x release without breaking changes; `:latest` works too,
but will also move to 2.0 one day (see [Image tags](#image-tags)).

Open `http://localhost:3000/admin`, sign in with that email and password, create an event and print its QR code.

> [!IMPORTANT]
> Phone browsers only open the camera on **HTTPS** pages. Put Guestroll behind a
> reverse proxy with a certificate before the event. The
> [deployment guide](docs/deployment.md) has copy-paste setups for Caddy, Traefik
> and nginx.

### With Docker Compose

Every [release](https://github.com/achedon12/guestroll/releases/latest) has an
install kit, `guestroll-vX.Y.Z-compose.zip`: a `docker-compose.yml` pinned to
that version and a commented `.env.example`. The same files are in this
repository, and the [three commands above](#up-and-running-in-under-5-minutes)
download them.

1. Copy `.env.example` to `.env` and fill in at least `PUBLIC_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Start it: `docker compose up -d`
3. Open `PUBLIC_URL/admin`, sign in with your `ADMIN_EMAIL` and password, create an event and print its QR code.

Every setting is described in [Configuration](docs/configuration.md).
Sign in at `/admin` with your email and password (without `ADMIN_EMAIL`, the
username `admin` until you add an address). Forgot to set `ADMIN_PASSWORD`? A password is
generated on first start and printed once in `docker logs guestroll`.

### Image tags

The image is on GHCR (`ghcr.io/achedon12/guestroll`) and Docker Hub
(`achedon12/guestroll`), for `linux/amd64` and `linux/arm64`, with the same tags:

| Tag | Follows |
|---|---|
| `1.0.0` | One exact release, never moved: pin this in production |
| `1.0` | The newest patch of 1.0 (fixes only) |
| `1` | The newest 1.x release: new features, nothing that breaks (see the [stability promise](docs/stability.md)) |
| `latest` | The newest release, whatever its major version |
| `0` | The last 0.x release, frozen: no more fixes |

## Screenshots

| Guest page | Dark theme | Contact sheet |
|---|---|---|
| <img src="docs/assets/screenshots/guest.png" alt="Guest page: the camera in the event color, an exposure counter, the guest's own prints" width="260" /> | <img src="docs/assets/screenshots/guest-dark.png" alt="Guest page in the dark theme" width="260" /> | <img src="docs/assets/screenshots/moderation.png" alt="Moderation contact sheet with three photos selected" width="260" /> |

| QR code designer | Live wall |
|---|---|
| <img src="docs/assets/screenshots/share.png" alt="QR code designer with a logo, rounded dots and a caption" width="400" /> | <img src="docs/assets/screenshots/wall.png" alt="Full-screen live wall showing a print credited to its photographer" width="400" /> |

## Documentation

| | |
|---|---|
| [Weddings](docs/wedding-photo-sharing.md) | Self-hosted wedding photo sharing, and a checklist for the day |
| [Parties and events](docs/event-photo-sharing.md) | Birthdays, company parties, conferences, reunions |
| [Getting started](docs/getting-started.md) | Install, first event, the day of the event |
| [Deployment](docs/deployment.md) | Docker, Compose, reverse proxies, HTTPS, backups, upgrades |
| [Configuration](docs/configuration.md) | Every environment variable |
| [Stability promise](docs/stability.md) | What stays compatible from one version to the next |
| [Admin guide](docs/admin-guide.md) | Events, moderation, sharing, live wall, stats |
| [Customization](docs/customization.md) | Replace the capture component, theme, translations |
| [Security](docs/security.md) | Threat model and every protection in place |
| [Architecture](docs/architecture.md) | How the code is organised |
| [HTTP API](docs/api.md) | Routes, payloads and error codes |
| [Development](docs/development.md) | Run locally, tests, conventions |

## How it compares

|  | Guestroll | Hosted SaaS apps | Shared cloud album |
|---|---|---|---|
| Price | Free | Paid per event or subscription | Free |
| Your photos stay on | Your server | Their servers | Google / Apple |
| Guests need an account | No | No | Often |
| Camera opens from the QR code | Yes | Yes | No |
| Live wall | Yes | Depends on the plan | No |
| Open source | MIT | No | No |

More in [how it compares](docs/alternatives.md): hosted guest photo apps, shared
cloud albums and other self-hosted software.

## Stay up to date

Get notified when a new version is out, and only then:

1. Click **Watch** at the top of [the repository](https://github.com/achedon12/guestroll).
2. Choose **Custom**, tick **Releases**, then **Apply**.

Or follow the [releases feed](https://github.com/achedon12/guestroll/releases.atom)
in any RSS reader. Each release lists what changed and what to do before
upgrading, see [the changelog](CHANGELOG.md) and [upgrades](docs/deployment.md#upgrades).
Security fixes are announced in the
[security advisories](https://github.com/achedon12/guestroll/security/advisories).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md)
first. It takes two minutes and explains the few rules that keep the project secure.

If Guestroll saved your wedding photos, a ⭐ helps other people find it.

## Support the project

Guestroll is free, with no paid plan and no ads. If it kept your party's photos
together, you can buy the next evening of work on it through
[Ko-fi](https://ko-fi.com/achedon12), [PayPal](https://www.paypal.me/achedon12)
or [GitHub Sponsors](https://github.com/sponsors/achedon12). Thank you!

The home page and the admin of an instance link to these pages too, never the
pages guests see. `SUPPORT_LINKS=off` removes them (see [Configuration](docs/configuration.md#home-page)).

## License

[MIT](LICENSE) © achedon12
