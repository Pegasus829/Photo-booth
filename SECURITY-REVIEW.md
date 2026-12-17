# Security review

Point-in-time review of [Pegasus829/Photo-booth](https://github.com/Pegasus829/Photo-booth), a fork of [achedon12/guestroll](https://github.com/achedon12/guestroll).

| | |
|---|---|
| Date | 17 December 2026 |
| Fork `develop` | `aa6c810` |
| Fork `party` | `9c9d846` |
| Upstream `develop` | `b1d5ed5` |
| Method | Source review, dependency audit from the lockfile, and GitHub repository settings. The running app was not probed. |

This page records the review and its recommendations. The threat model and the protections the app already documents are in [docs/security.md](docs/security.md). How to report a vulnerability is in [SECURITY.md](SECURITY.md).

## Conclusion

No critical or high remote break was confirmed. A photo stays behind a guest cookie, an in-scope admin session, or an unlocked gallery link. Admin routes re-check the session and the event scope. Uploads are identified by their bytes and re-encoded. Production dependencies reported **0** advisories with `npm audit --omit=dev`.

The remaining items are hardening, owner-level abuse, and how this fork tracks upstream.

## Scope

Reviewed on fork `develop`, with the fork-only changes on `party` checked for access-control effect:

- Admin sign-in, sessions, cookies, two-step verification, single sign-on, and route guards
- Guest join, access codes, booth keys, gallery links, and media serving
- Uploads, storage paths, ZIP exports, and backup restore
- Outbound requests: SMTP, webhooks, cloud export, library sync, updates, and the optional updater
- Injection, HTML rendering, Content-Security-Policy, and security headers
- Docker defaults, GitHub Actions, and dependency advisories

`party` adds anonymous-statistics CI wording, caption saving when a host previews the guest page, and extra photo frames. The caption route still writes only a photo whose guest id matches the browser’s guest cookie. `captionWrite` in `src/lib/policy.ts` remains the check.

## Recommendations

### 1. Keep the deployed branch scanned

Fork `develop` is 4 commits behind upstream `develop`. `party` is 15 commits behind upstream `develop`. Dependabot security updates are disabled on the fork. Neither `develop` nor `party` is a protected branch.

The `party` workflow lints, typechecks, runs unit and integration tests, builds, and smokes the photo booth. It does not run CodeQL, `npm audit`, or the full end-to-end suite. The inherited security workflow does run those checks on pull requests.

Recommendations:

- Enable Dependabot security updates on the fork.
- Protect the branch that is deployed.
- Require the security workflow, including CodeQL and `npm audit`, on that branch.
- Merge or rebase upstream before treating `party` as the release branch.

### 2. Apply the webhook address rules to SMTP

An owner can set the SMTP host to a hostname or an IPv4 literal. The form accepts loopback, private, and link-local addresses. Nodemailer then connects with the default DNS lookup. Webhooks and the cloud export refuse those addresses unless a documented switch is on.

The mail test returns up to 300 characters of the relay error. That text can distinguish a refused connection, a timeout, a greeting, and an authentication failure.

Recommendation: refuse private, loopback, and metadata addresses for SMTP by default, pin DNS at connect time, and show a fixed error in the admin.

Relevant files: `src/app/api/admin/mail/route.ts`, `src/lib/mail/transport.ts`, `src/app/api/admin/mail/test/route.ts`.

### 3. Require re-authentication before unlinking single sign-on

Linking an identity asks for the current password and, when it is on, the second factor. `DELETE /api/admin/me/oidc` unlinks with the session alone. A stolen session can remove the identity provider. An account created by single sign-on has no password of its own (`passwordLogin: false`), so the holder can be left without a way to sign in until an owner resets the account.

Recommendation: require the same re-authentication as linking. For an account without a password, require a fresh provider sign-in. Require the second factor when it is enabled.

Relevant file: `src/app/api/admin/me/oidc/route.ts`.

### 4. Restrict modes on the data folder and the main database

Photo files are written `0640`. `faces.db` and `.session-secret` are `0600`. `DATA_DIR` and `guestroll.db` are created with the process umask, often readable by other local accounts. The database stores booth keys and gallery tokens in plaintext.

This is a local confidentiality issue. A remote media request still fails without the matching cookie or session. On a shared host, another OS account that can read the folder can copy the database.

Recommendation: create `DATA_DIR` as `0700` and set `guestroll.db`, including the WAL and SHM files, to `0600`. Keep the volume private in every deployment: a copy of it is the instance.

Relevant files: `src/lib/db/client.ts`, `src/lib/storage/local.ts`, `src/lib/db/schema.ts`.

### 5. Make backup restore replace files only after the new copy is complete

Restore is limited to owners and refuses path tricks in the archive. After those checks, it deletes every stored file and then writes the archive. A later disk or storage error can leave the photos gone while the old database still points at them. The restore upload has no application size cap.

Recommendation: write restored files beside the live tree and swap only after every object is in place. Cap the restore body the way other uploads are capped. Allow-list the filename shapes the app actually writes.

Relevant files: `src/lib/backup.ts`, `src/app/api/admin/backup/restore/route.ts`.

### 6. Treat owner outbound features as network access

Library sync may reach private networks by default, which matches Immich and Nextcloud on a home or Docker network. Loopback stays blocked unless `LIBRARY_ALLOW_LOOPBACK=true`. Link-local addresses and cloud metadata stay blocked.

`WEBHOOK_ALLOW_PRIVATE` and `CLOUD_ALLOW_PRIVATE` turn the address filter off for those features, including loopback and metadata.

The address checker unwraps IPv4-mapped addresses, compatible addresses, well-known NAT64, and 6to4. IPv4-translated addresses in `::ffff:0:0/96` are classified as public. That spelling was not reachable on the review host.

Recommendations:

- On a locked-down host, set `LIBRARY_ALLOW_LAN=false` and leave the private switches off.
- Document that the two private switches open every refused address, including metadata.
- Treat `::ffff:0:0/96` as embedded IPv4.

Relevant files: `src/lib/config.ts`, `src/lib/security/addresses.ts`, `docs/configuration.md`.

### 7. Tighten first boot and recovery codes

If `ADMIN_PASSWORD` is unset, the first start prints a generated owner password to the logs. Anyone who can read those logs during first boot can sign in. `ADMIN_PASSWORD` has no minimum length. The admin UI requires 10 characters for passwords set there.

Recovery codes carry about 40 random bits, are single-use, and are stored as `HMAC-SHA256` with the fixed key `guestroll-recovery`. After a database leak that does not include the session secret, those hashes are cheap to try offline. Using a recovered code still needs the first factor.

Recommendations:

- Set `ADMIN_PASSWORD` and `ADMIN_EMAIL` before the first start, and restrict log access.
- Refuse an `ADMIN_PASSWORD` shorter than the UI minimum, the same way a short `SESSION_SECRET` is refused.
- Store recovery codes with a slow hash, or key the hash with an instance secret.

Relevant files: `src/lib/auth/admin.ts`, `src/lib/config.ts`, `src/lib/auth/totp.ts`.

### 8. Deploy with the documented host rules

These stay true across upstream changes, because they are operator settings.

- Serve HTTPS. Production cookies are `Secure` only then, and phones need HTTPS for the camera.
- Set `PUBLIC_URL` to the public origin. Without it, links and some redirects follow the request host.
- Set `TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For` and `X-Real-IP`. With the switch on and those headers left as the client sent them, rate limits can be keyed on a chosen address.
- Set `HOST_BIND=127.0.0.1` and put the TLS proxy in front. The compose default publishes the app port on `0.0.0.0`.
- Keep the optional updater off unless one-click updates are required. That container mounts the Docker socket, which is root on the host.
- When `STORAGE_DRIVER=s3`, keep the bucket private. The app serves photos through `/api/media` and does not make the bucket public. A public bucket would expose objects outside that check.
- Set `ANONYMOUS_STATS=false` if this instance should not send the daily usage ping. On fork `develop`, fork `party`, and current upstream, sharing is on in production when the variable is unset.
- Leave `FACE_SEARCH` off unless face search is explicitly wanted. Face prints are biometric data.

### 9. Keep the documented guest trade-offs in the operating notes

- Videos are stored as filmed. A phone’s location can remain in the file when the phone recorded one.
- A live gallery token that this browser has not unlocked answers `403`. An unknown, expired, or revoked token answers `404`. The token is 32 characters, so this difference is an information leak rather than a practical way to open a gallery.
- Guestbook text is rendered as plain text. Unlike captions, it can still contain bidirectional overrides, which can visually reorder nearby text.

## Dependency audit

`npm audit --package-lock-only --omit=dev` found 0 vulnerabilities.

The full lockfile, including development dependencies, reported moderate advisories in `drizzle-kit`’s old `esbuild` (`GHSA-67mh-4wv8-2f99`), `minimatch`, and `semver`. Those packages do not ship in the production image. Do not expose a development server that loads the old `esbuild` to an untrusted network.

## What survives upstream changes

Checked against upstream `develop` at `b1d5ed5`. The files behind the code findings were unchanged there.

**Stay true after upstream changes**, because they are fork process or operator settings:

- Scan and protect the branch this fork deploys.
- HTTPS, `PUBLIC_URL`, `TRUST_PROXY`, localhost bind, private `DATA_DIR` and backups, private S3 bucket, and the updater kept off unless needed.
- Set `ADMIN_PASSWORD` before first boot and treat logs as secrets.
- `ANONYMOUS_STATS=false` when this instance should not ping the upstream maintainer.
- `FACE_SEARCH` left off unless wanted.
- Warn hosts that videos keep phone metadata.

**Stay true after a sync with current upstream, and stop applying only if upstream later changes the code**:

- SMTP address rules and the mail-test error text
- Single sign-on unlink re-authentication
- Data-folder and database file modes
- Restore ordering and the restore size cap
- Library LAN default, the private-address switches, and `::ffff:0:0/96`
- `ADMIN_PASSWORD` minimum length
- Recovery-code hashing
- Gallery `403` versus `404`
- Guestbook bidirectional overrides
- The development-only `drizzle-kit` advisory

**Describe this fork as it stood on the review date**, and go stale once the fork catches up or its workflows change:

- How far `develop` and `party` are behind upstream
- `develop` having no recorded workflow runs
- `party` CI omitting CodeQL, `npm audit`, and the full end-to-end suite

A local patch to an upstream file is overwritten if the fork later takes upstream’s version of that file, unless the fork keeps its change.

## Confirmed controls

These held in the source reviewed:

- Every admin API handler that is not public uses `requireAdmin` or `requireEventAdmin`. Out-of-scope events answer `404`.
- `/api/media` and voice-note audio re-check access on every request. Missing and unauthorized answers are the same `404`.
- Guest cookies, gallery cookies, and admin cookies are `HttpOnly` and `SameSite=Lax`, and `Secure` in production.
- State-changing requests require a matching `Origin`.
- Images are identified by bytes, re-encoded, and stored under server-generated ids outside the web root. User SVG is refused.
- Webhooks, cloud export, and library sync check the address the connection actually uses, and they do not follow redirects.
- Secrets saved in the admin are encrypted at rest and are not reused after the host or account changes.
- Pages carry a nonce Content-Security-Policy. Served media carries `default-src 'none'; sandbox`.
- Queries go through Drizzle with bound values. Email HTML is escaped. CSV cells that look like spreadsheet formulas are kept as text.
- `/api/metrics` answers `404` without a matching bearer token of at least 16 characters.
- The app container does not mount the Docker socket. Only the optional updater does, and it requires a token of at least 24 characters.

## Limits of this review

The review read source, tests, the lockfile, and repository settings. It did not send requests to a running instance, and it did not review a deployed host’s proxy, disk permissions, or bucket policy. Findings that depend on those settings are listed above as operator recommendations.
