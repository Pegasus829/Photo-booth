# HTTP API

The routes the interface uses. They exist for the UI, not as a public
integration API: only `GET /api/health`, `GET /api/metrics` and
`GET /api/admin/backup?download=1` are covered by the
[stability promise](stability.md#http-api); every other route is internal and
may change in any release, along with the interface.

All mutating requests need a same-origin `Origin` header (browsers send it).
Errors are JSON: `{ "error": "<code>", "details"?: { field: message } }`.

| Code | Status | Meaning |
|---|---|---|
| `bad_request` | 400 | Invalid input, see `details` |
| `unauthorized` | 401 | Not signed in as admin, or wrong password |
| `invalid_code` | 401 | Wrong event access code |
| `forbidden` | 403 | Cross-site request, or the guest hasn't joined the event |
| `uploads_closed` | 403 | Uploads are off or past their closing time |
| `quota_reached` | 403 | The guest reached the per-guest limit |
| `not_found` | 404 | Doesn't exist, or exists but isn't yours |
| `videos_off` | 403 | A video sent to an event that takes photos only |
| `too_large` | 413 | Body above `MAX_UPLOAD_MB` (`MAX_VIDEO_MB` for a video), or a JSON body above its cap (64 KB by default, see [Security](security.md#request-size)) |
| `video_too_long` | 413 | A video longer than `MAX_VIDEO_SECONDS` |
| `invalid_image` | 415 | Not a supported image |
| `invalid_video` | 415 | Not an MP4, MOV or WebM with a video track |
| `reactions_off` | 403 | The event doesn't take hearts now (turned off, or the album isn't shared) |
| `games_off` | 403 | The game is off for this event |
| `vote_closed` | 409 | No vote is open |
| `already_voted` | 409 | This guest session already voted |
| `vote_not_eligible` | 403 | This guest session was made after the vote opened, less than ten minutes ago or without sending a photo |
| `captions_off` | 403 | The event doesn't take guests' captions (*Guests can add a caption* is off) |
| `caption_locked` | 403 | The hosts hid, removed or wrote this photo's caption: the guest can't change it |
| `caption_changed` | 409 | The guest changed the caption since the hosts read it: approve the new words, not the old |
| `rate_limited` | 429 | Slow down; see `Retry-After` |

## Guest routes

Authenticated by the `gr_guest` cookie.

| Route | Body | Response |
|---|---|---|
| `POST /api/e/:slug/join` | none | `{ ok }`. Events without an access code only. `429` past 60 new guest sessions a minute per address (behind `TRUST_PROXY`) or 1,000 per event; the same limit applies wherever a first request makes a guest session |
| `POST /api/e/:slug/unlock` | `{ code }` | `{ ok }` |
| `POST /api/e/:slug/guest` | `{ name }` | `{ name }`. Stored in the cookie. |
| `POST /api/e/:slug/spot` | `{ at }` (a place's code) | `{ spot: { id, label } }`: remembered in the cookie (one place per event, for the 10 most recent events; a cookie too full skips it), so later photos, videos and messages from this browser carry it; `{ spot: null }` for a code that isn't one of the event's places, which changes nothing. Needs access to the event |
| `POST /api/e/:slug/booth` | `{ key }` | `{ ok }`: sets this device up as the event's booth; `403` for a wrong or replaced key |
| `POST /api/e/:slug/photos?at=<spot id>` | multipart, field `photo`, optional `challenge` (a challenge id), `caption` (see *Captions* below) and `taken` (the date the camera wrote, `YYYY-MM-DDTHH:mm:ss[±HH:MM]`, read by the page before it compresses the photo; the file's own EXIF date wins) | `201 { photo: PhotoDto }`; an unknown challenge, or a place of another event, is ignored, and so is an `at` that is no longer a place (no place, not the remembered one). Without `at`, the place remembered by `POST /api/e/:slug/spot`, if it still exists; never for the photo booth |
| `POST /api/e/:slug/photos?at=&challenge=` (video) | `Content-Type: application/vnd.guestroll.video`, `X-Poster-Bytes: <n>`, optional `X-Caption: <percent-encoded UTF-8>`; the body is the poster frame (a JPEG, `n` bytes), then the video | `201 { photo: PhotoDto }` with `video: { durationMs }`. The event must accept videos. Not multipart, so the video streams to disk instead of memory. |
| `POST /api/e/:slug/photos` with `Idempotency-Key: <key>` (photo or video) | as above | The first time, `201` as above. Sent again by the same guest to the same event with the same key: `200 { photo }`, the photo stored the first time, with `Idempotent-Replayed: true`; nothing is stored or counted again (see below) |
| `DELETE /api/e/:slug/photos/:id` | | `{ ok }`: the guest's own photo, files included; `404` otherwise |
| `PATCH /api/e/:slug/photos/:id` | `{ caption: string \| null }` | `{ photo: PhotoDto }`: the guest's own photo's caption written, changed, or removed with `null` or a blank string; `404` otherwise |
| `GET /api/e/:slug/photos?before=<ms>&scope=all&moment=<id>` | | `{ photos: PhotoDto[], nextCursor }`: the guest's own photos; with `scope=all` and a shared album, the others' approved ones too. `moment`: a moment id of the programme, or `none` (photos outside the programme); ignored without one. While the event takes hearts, visible photos carry `reactions` and `reacted` |
| `PUT /api/e/:slug/photos/:id/reaction` | | `{ reacted: true, reactions }`: the guest's heart on a visible photo of a shared album (see below) |
| `DELETE /api/e/:slug/photos/:id/reaction` | | `{ reacted: false, reactions }`: the heart taken back |
| `GET /api/e/:slug/games` | | The guest's games: `{ bingo: { size, cells: [{ label, state: "done" \| "pending" \| "empty" }], lines } \| null, leaderboard: { guests, places, score } \| null, vote }`. `vote` is `{ id, status: "open", candidates: [photoId], voted }`, `{ id, status: "closed", winner }`, or `null`: never the counts. `403 games_off` when no game is on for guests |
| `POST /api/e/:slug/games/vote` | `{ photoId }` | `{ voted: true }`: this guest session's ballot in the open vote. `409 already_voted` for a second one, `403 vote_not_eligible` for a session made after the vote opened (until it is ten minutes old and has sent a photo), `409 vote_closed`, `404` for a photo not in the vote, `403` for the photo booth and for `games_off` |
| `GET /api/e/:slug/logo?v=<n>` | | The event logo (PNG), public with the slug |
| `GET /api/e/:slug/page-image/<image\|card>.<width>.<avif\|webp>?v=<n>` | | A picture of the custom guest page, at one of its encoded widths (`guestPage.image.widths`): with the slug once the page is on, to the event's hosts only while it's off; `404` otherwise |
| `GET /api/media/:id?v=thumb\|display\|original\|play[&download=1]` | | The image, if the viewer may see it. For a video, `thumb` and `display` are its poster, `original` the video as filmed, and `play` the same video for whoever may see its poster. `original` and `play` honour `Range`. |

| `POST /api/e/:slug/contact` | `{ email }` | `{ email }`. Only on events that collect emails. |
| `DELETE /api/e/:slug/contact` | | `{ ok }`, the address is deleted |

| `GET /api/e/:slug/messages` | | `{ messages: MessageDto[] }`, the guest's own |
| `POST /api/e/:slug/messages?at=<spot id>` | multipart: `text` and/or `audio`, `seconds` | `201 { message }`; the place as for photos |
| `DELETE /api/e/:slug/messages/:id` | | `{ ok }`, the guest's own only |
| `GET /api/messages/:id/audio[?download=1]` | | The voice note, if the viewer may hear it |
| `POST /api/e/:slug/faces` | multipart: `selfie` (an image, 10 MB or `MAX_UPLOAD_MB` at most) and `consent=yes` (the guest's explicit agreement, checked by the server too) | `{ photos: PhotoDto[] }`: the album's photos this guest may see and appears in (with `reactions` while hearts are on). *Find my photos* only: `403 face_search_off` unless the instance (`FACE_SEARCH`) and the event allow it; `403` for the hosts, gallery links and anyone who hasn't joined the event; `400 { consent \| selfie: "required" }`; `415 invalid_image`; `422 no_face` or `422 several_faces`; `413 too_large`; `429` past 5 searches per guest, 20 per address (behind `TRUST_PROXY`) or 60 per event in 10 minutes, failed ones included, or while the engine is busy. The selfie is read in memory and never stored or logged; see [Security](security.md#find-my-photos) |

#### Sending the same photo again

A phone that loses the answer to an upload (locked screen, network gone) can't
tell whether the server stored the photo, so it sends it again. To keep that
from storing it twice, the guest page gives each photo or video an id when it is
taken, keeps it with the file while it waits to be sent, and sends it as the
`Idempotency-Key` header with every attempt (the photo booth does the same for
each shot).

- The key is 16 to 64 letters, digits, `-` or `_` (the page sends a UUID).
  Anything else is `400 { error: "bad_request", details: { idempotencyKey: "invalid" } }`.
- A key belongs to one guest at one event: another guest, or another event,
  sending the same key gets a photo of its own.
- A key already used answers `200` with that photo before the upload limits,
  the per-guest quota and the closing time are checked, so a resend never
  uses them up nor is refused by them. Its body is not read: the key names the
  photo, whatever is sent with it.
- Two requests with the same key at once leave one photo: the second waits its
  turn (`429`, as for any two uploads of one guest) or, if it got in, gets the
  first one's photo.
- Once the guest or the hosts delete the photo, its key is free again: a later
  resend of the same capture stores it again.
- Without the header, every upload is a new photo, as before (scripts, the
  photographer import).

#### Captions

A guest's caption on their own photo, while *Guests can add a caption* is on
(`guestCaptions`: on for new events, off for events created before the
feature).

- Plain text, 140 Unicode code points at most once normalized: line breaks and
  tabs turned into spaces; control characters, bidirectional overrides and
  isolates, and characters that draw nothing (zero-width spaces, word joiners,
  Hangul fillers, tag characters outside subdivision flags) removed; at most
  three combining marks per character; spaces collapsed and trimmed; NFC last.
  Nothing visible left means no caption. Longer: `400 { details: { caption:
  "too_long" } }`; not a string, or an `X-Caption` that isn't percent-encoded
  UTF-8 (only the characters `encodeURIComponent` writes): `"invalid"`. Never
  parsed as HTML or Markdown.
- Sent with the upload, it is stored with the photo. While captions are off,
  or from a device that was ever the event's photo booth, it is dropped and the
  photo stored all the same. Such a device can't caption afterwards either
  (`403 forbidden`), even once the booth is turned off: it is a shared kiosk,
  and its photos never carry `captionEditable: true`.
- In pre-moderation (*Approve each photo first*) a guest's caption is
  `pending` until the hosts approve it. Approving a pending photo approves
  its caption too, if the approval names the words the hosts were shown
  (`captions` below): a caption the guest changed in between keeps waiting.
  A caption changed later goes back to `pending`. Once uploads are closed or
  the event has ended, every change is `pending`, whatever the moderation.
  Otherwise it is `visible` at once.
- A resend with the same `Idempotency-Key` returns the photo as stored,
  caption included, and changes nothing, whatever caption it carries. The
  guest page sends a caption written since the first attempt as a `PATCH` once
  it has the photo.
- `PATCH` answers `403 captions_off` while captions are off, `403
  caption_locked` once the hosts hid, removed or wrote the caption, `404` for
  a photo that isn't the guest's or that the hosts hid. Rate-limited per guest,
  per event and per address (see [Security](security.md#abuse)).
- Other guests and gallery links get `caption` only once it's `visible` and
  while captions are on; the author also gets their own `pending` one, with
  `captionStatus`. The live wall shows visible captions when its
  `showCaptions` style is on.

#### Hearts

Guests who joined the event can put a heart on its photos while the hosts share
the album and leave *Guests can react with a heart* on (`guestReactions`).

- One per guest (the `gr_guest` cookie) and photo. Both methods are idempotent:
  a second `PUT`, even sent at the same moment, keeps one heart; a `DELETE`
  with nothing to take back answers the same way. `reactions` is the photo's
  count afterwards, everyone's hearts included.
- `403 forbidden` without a guest cookie for the event: a stranger, a gallery
  link's visitor (links are read-only), an admin's session alone.
  `403 reactions_off` when the event doesn't take hearts. `404` for a pending,
  hidden or deleted photo, or one of another event.
- Closed uploads don't close hearts. Rate-limited per guest, per event and per
  address (see [Security](security.md#abuse)).
- Nobody learns who gave a heart: guests get the count and their own state,
  admins the count.

### Gallery link routes

Authenticated by the `gr_share` cookie, set by `unlock`.

| Route | Body | Response |
|---|---|---|
| `POST /api/g/:token/unlock` | `{ password }` | `{ ok }`, or `invalid_code` |
| `GET /api/g/:token/page-image/<image\|card>.<width>.<avif\|webp>?v=<n>` | | The same pictures behind the gallery link, once unlocked and while the custom page is on |
| `GET /api/g/:token/photos?challenge=&moment=&before=<ms>` | | `{ photos, nextCursor }`, visible photos only; `403` until unlocked |
| `GET /api/g/:token/messages?before=` | | `{ messages, nextCursor }`, when the hosts share the guestbook |
| `GET /api/g/:token/archive` | | Streamed ZIP, if the link allows downloads |

A **souvenir link** (`share.souvenir`, made by publishing the souvenir album)
shows the album's visible photos only, in its order, in one page
(`nextCursor: null`), with visible captions and, while the event shows hearts,
`reactions`. Its ZIP holds those photos; `messages` is `403`.

| Route | Body | Response |
|---|---|---|
| `POST /api/unsubscribe/:token` | | `{ ok }`: deletes the guest's address for that event (every copy of it) and the album emails to it. `:token` comes from the link in the souvenir email; `404` when it isn't one. Same-origin only. A plain form post (`application/x-www-form-urlencoded`, the page without JavaScript) always gets `303` back to `/unsubscribe/:token`, never JSON: the page then says it's done, or, with `?refused=1` (another origin), that nothing was deleted |

```ts
interface PhotoDto {
  id: string;
  width: number;
  height: number;
  guestName: string | null;
  status: "visible" | "pending" | "hidden";
  mine: boolean;
  downloads?: number; // admins only
  favorite?: boolean;  // admins only
  reactions?: number;  // guests' hearts, visible photos only: admins always, guests while hearts are on
  reacted?: boolean;   // guests only: whether this guest gave one
  caption?: string;    // see Captions: admins always, others once visible
  captionStatus?: "visible" | "pending" | "hidden"; // the author; admins always, "hidden" without caption: removed
  captionEditable?: boolean; // the author: whether PATCH may change it
  challengeId: string | null;
  createdAt: number;  // epoch ms
}
```

## Admin routes

Authenticated by the `gr_admin` cookie. Routes under `/api/admin/events/:id`
answer `404` for events outside an organizer's scope; event creation and
deletion, accounts and email settings are for owners (`403` otherwise).

| Route | Body | Response |
|---|---|---|
| `POST /api/admin/login` | `{ email, password }` | `{ ok }`. `email` is case-insensitive; for an account without one yet, its username (`username` is accepted as the old name of the field). Without either, the first owner (`ADMIN_USERNAME`) while it has no email. An unknown email and a wrong password both answer `401 unauthorized`. |
| `POST /api/admin/login/code` | `{ code }` (authenticator or recovery code) | `{ ok }`; required when login answered `{ codeRequired: true }` |
| `GET /api/admin/me/two-factor` | | `{ enabled, recoveryCodesLeft }` |
| `POST /api/admin/me/two-factor` | `{ action: "start" }`, `{ action: "confirm", code }`, `{ action: "recovery", code }` | `{ secret, uri, qr }` / `{ enabled, recoveryCodes }` / `{ recoveryCodes }` |
| `DELETE /api/admin/me/two-factor` | `{ password, code }` | `{ enabled: false }` |
| `POST /api/admin/logout` | | `{ ok }` |
| `POST /api/admin/password` | `{ current, next }` | `{ ok }`, for the signed-in account |
| `GET /api/admin/me` / `PATCH` | `{ name?, email?, currentPassword?, cancelPendingEmail? }` | `{ account, confirming }`. A new `email` (the sign-in address) needs `currentPassword` (an account without a password: `401 { sso: "reauth" }` unless it signed in by single sign-on in the last 10 minutes); `400 { email: "taken" }` when another account uses it. With email set up it becomes `account.pendingEmail` and a link is mailed to it (`confirming: true`, `429` past 5 an hour); without, `403 { email: "ask_owner" }` for an organizer, set at once for an owner. Refused in the demo. |
| `POST /api/admin/confirm-email/:token` | | Public, the token is the credential: the pending address becomes the sign-in address. `{ ok, email }`; `400 { email: "taken" }` when another account got it since; `404` for a used, replaced or expired link |
| `GET /api/admin/accounts` | | Owners: `{ accounts }` |
| `POST /api/admin/accounts` | `{ email, role, name?, eventIds?, password?, username? }` | `201 { account, password }`; `password` is the generated one, else `null`. `email` is required and unique (`400 { email: "taken" }`); `username` is made from it when absent |
| `PATCH /api/admin/accounts/:id` | same fields, or `{ resetPassword: true }`, `{ resetTwoFactor: true }` | `{ account, password }`. An `email` set here is confirmed (the owner is trusted) and replaces a pending one; not for your own account (`400 { email: "self" }`) |
| `DELETE /api/admin/accounts/:id` | | `{ ok }` |
| `GET /api/admin/events` | optional `?page`, `perPage` (1–100, default 20), `q` (name contains) | without `page` or `q`: `{ events: EventSummary[] }`, every event; with them: `{ events, total, page, pageCount }` |
| `POST /api/admin/events` | event fields, `name` required | `201 { event }` |
| `GET /api/admin/events/:id` | | `{ event }` |
| `PATCH /api/admin/events/:id` | any event fields | `{ event }` |
| `DELETE /api/admin/events/:id` | | `{ ok }`, photos deleted from disk |
| `POST /api/admin/events/:id/rotate` | | `{ event }` with a new slug |
| `POST /api/admin/events/:id/logo` | multipart, field `logo` | `{ event }` |
| `DELETE /api/admin/events/:id/logo` | | `{ event }` |
| `POST /api/admin/events/:id/page-image/image\|card` | multipart, field `image` (15 MB at most) | `{ event }`: the custom guest page's picture or invitation, encoded in AVIF and WebP; `415` if it isn't an image |
| `DELETE /api/admin/events/:id/page-image/image\|card` | | `{ event }` |
| `GET /api/admin/events/:id/qr?format=svg\|png&size=512..4096&download=1&spot=<id>` | | The styled QR code; with `spot`, that place's code (`/e/<slug>?at=<id>`) captioned with its name |
| `GET /api/admin/invitations` | | `{ invitations }`: pending ones (owners) |
| `POST /api/admin/invitations` | `{ email, role, eventIds }` | `201 { invitation, url, emailed }`; `400 { email: "taken" }` for an address an account signs in with |
| `DELETE /api/admin/invitations/:id` | | `{ ok }` |
| `POST /api/admin/invite/:token` | `{ name, password }` (public, the token is the credential) | `201 { ok }` and signed in; the account signs in with the invited email. `400 { email: "taken" }` when an account took that address since (the link stays usable); `404` for a spent, expired or revoked link |
| `GET /api/metrics` | `Authorization: Bearer <METRICS_TOKEN>` | Prometheus text format; `404` without the token |
| `GET /api/admin/events/:id/cloud` | | `{ configured, exports }`: the latest cloud exports with their progress |
| `POST /api/admin/events/:id/cloud` | `{ scope: "visible" \| "favorites" }` | `202 { export }`: queued, sent in the background |
| `GET/PUT/DELETE /api/admin/cloud` | `{ url, user, password, folder, autoExport }` | The WebDAV settings (owners; the password is never returned) |
| `POST /api/admin/cloud/test` | same body | `{ ok, message? }` |
| `GET/PUT/DELETE /api/admin/library/immich` | `{ url, apiKey }` | The Immich destination of the photo library sync (owners; the key is never returned, `{ library: { immich: { url, hasApiKey }, webdav } }`); an empty key keeps the saved one for the same address |
| `GET/PUT/DELETE /api/admin/library/webdav` | `{ url, user, password, folder }` | The Nextcloud / WebDAV destination, same rules |
| `POST /api/admin/library/:destination/test` | same body | `{ ok, version?, user? }` or `{ ok: false, message }` |
| `GET /api/admin/events/:id/library` | | `{ targets }`: per destination, the event's settings and `sent`, `pending`, `failed`, `lastError` (owners) |
| `PUT /api/admin/events/:id/library` | `{ destination: "immich" \| "webdav", enabled, auto, scope: "visible" \| "favorites", videos, album }` | `{ targets }` |
| `POST /api/admin/events/:id/library/sync` | `{ destination }` | `202 { queued, targets }`: *Send now*, sent in the background |
| `POST /api/admin/events/:id/booth` | | `{ boothKey }`: turns the photo booth on, or replaces its link |
| `DELETE /api/admin/events/:id/booth` | | `{ ok }`: turns it off |
| `GET /api/admin/events/:id/games` | | `{ settings, challenges, bingoReady, leaderboard, bingos, vote }`: the games as the tab and the wall show them. `leaderboard: { guests, places }` of `{ label, score, rank }` (null when off), `bingos: [{ id, name, at }]` newest first (`name` null without one), `vote: { status, source, createdAt, closedAt, total, candidates: [{ photoId, votes, guestName }], winner }` or `null` |
| `PATCH /api/admin/events/:id/games` | `{ leaderboard?, leaderboardGuests?, bingo?, bingoSize?: 3\|4, vote? }` | The games, as above. All off on a new event |
| `POST /api/admin/events/:id/games/vote` | `{ source: "favorites"\|"loved", count? }` (2 to 12, 6 by default) or `{ source: "manual", photoIds }` (2 to 12 published photos, not videos, in order) | `201`, the games. `400 { details: { vote: "vote_open" \| "not_enough" \| "invalid_photos" } }`; `403 games_off` |
| `PATCH /api/admin/events/:id/games/vote` | `{ status: "closed" }` | The games, with the winner (the most votes; a tie to the first listed; null without a vote). `400 { details: { vote: "no_vote" } }` when none is open |
| `POST /api/admin/events/:id/games/reset` | `{ game: "leaderboard"\|"bingo"\|"vote" }` | The games. Leaderboard and bingo count only photos sent from now on (the bingo deals new grids and forgets its bingos); the vote is deleted with its results |
| `GET /api/admin/events/:id/spots` | | `{ spots: [{ id, label, photos }] }` in the hosts' order; `photos` leaves hidden ones out |
| `POST /api/admin/events/:id/spots` | `{ label }` (1 to 40 characters, up to 100 places), or `{ labels: [...] }` for several | `201 { spot }`, or `201 { spots }` in the order given, at the end of the list |
| `PUT /api/admin/events/:id/spots` | `{ ids: [...] }` | `{ spots }` in this order; unknown ids are ignored, places left out go after the others |
| `GET /api/admin/events/:id/spots/qr?format=svg\|png&size=512..4096` | | ZIP of every place's QR code (`01-table-1.png`…), PNG 2048 px wide by default; `404` without places |
| `PATCH /api/admin/events/:id/spots/:spotId` | `{ label }` | `{ spot }` |
| `DELETE /api/admin/events/:id/spots/:spotId` | | `{ ok }`; its photos and messages stay, with no place |
| `GET /api/admin/events/:id/photos?status=&favorites=1&challenge=&spot=&moment=&before=&beforeId=` | | `spot`: a place id, or `none` for photos sent from no place. `moment`: a moment id, or `none` for photos outside the programme; `moments: { <moment id> \| none: n }` comes with the counts, empty without a programme. Each photo carries `spotId` (null for none). `{ photos, nextCursor, nextCursorId }`: send both back as `before` and `beforeId` for the next page (`before` alone skips photos sharing that millisecond) |
| `GET /api/admin/events/:id/photos?loved=1&before=&beforeId=&beforeLoves=` | | "Most loved": the visible photos with at least one heart, most hearts first, then newest first; `nextCursorLoves` too, to send back as `beforeLoves` with the other two. Every photo of every list carries `reactions` (visible ones) |
| `GET /api/admin/events/:id/photos?captions=pending&before=&beforeId=` | | The photos whose caption waits for approval (hidden photos left out), newest first |
| `GET /api/admin/events/:id/photos?…&counts=1` | | `{ counts: { all, pending, visible, hidden, favorites, loved, blurry, duplicates, captions } }` (`captions`: captions waiting for approval, hidden photos left out) for the challenge and spot given, and `places: { <spot id> \| none: n }`: the photos of each place under every filter but the place. The first page (no `before`) carries `counts` and `places` too |
| `GET /api/admin/events/:id/photos?…&ids=1` | | `{ ids, pendingVideos }`: every id the filter matches (5000 at most), and those of pending videos among them, for selecting a whole filter |
| `POST /api/admin/events/:id/photos` | `{ action: "approve"\|"hide"\|"favorite"\|"unfavorite"\|"delete", ids, captions? }` | `{ changed }`. With `approve`, `captions` is `{ [photoId]: caption }`, the waiting captions the hosts were shown: a pending photo's caption is approved with it only if it still reads the same; the answer is then `{ changed, captionsApproved }`, the ids whose caption went along |
| `PATCH /api/admin/events/:id/photos/:photoId` | `{ caption: string }` (the hosts' text, visible at once; blank removes), `{ caption: null }` (removes it and locks it), `{ captionStatus: "hidden" }`, `{ captionStatus: "pending" }` (back to waiting, the undo of a hide), or `{ captionStatus: "visible", seen }` (`seen`: the words the hosts read). Text the hosts write is theirs: the guest can't change it | `{ caption, captionStatus }`; `409 caption_changed` when the caption no longer reads `seen`; `404` for a photo of another event, or showing a caption that was removed |
| `POST /api/admin/events/:id/photos/import` | multipart: `photo`, optional `credit` | `201 { photo }`, visible at once |
| `POST /api/admin/events/:id/duplicate` | `{ name? }` | Owners: `201 { event }`, settings without photos |
| `GET /api/admin/events/:id/archive[?all=1\|?favorites=1][&places=1][&moments=1]` | | Streamed ZIP; `moments=1` puts each moment's photos in a folder (`01-ceremony/`…, before the place's) and the others in one named *Other moments* in the admin's language; `all=1` includes pending and hidden, `favorites=1` is the visible favorites; `places=1` puts each place's photos in a folder (`01-table-1/`…) and the rest in `no-place/` (named in the admin's language). With visible captions among them, a `captions.csv` (UTF-8 with BOM: `file`, the photo's path in the ZIP, folder included, `name`, `caption`; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'`) |
| `GET /api/admin/events/:id/moments` | | `{ moments, timeZone, effectiveTimeZone, instanceTimeZone, counts }`: the programme (`[{ id, label, start, end }]`, local times `YYYY-MM-DDTHH:mm`, `end` null or later), the event's zone (null: the server's `TZ`) and the photos per moment |
| `PUT /api/admin/events/:id/moments` | `{ moments: [{ id?, label, start, end? }], timeZone: string \| null }`: 20 at most, a label of 1 to 40 characters; `end` may be `HH:mm` (on the start's day, or the next when earlier); 7 days at most | The same state as `GET`. `[]` removes the programme |
| `GET /api/admin/events/:id/books` | | `{ books: PhotoBookDto[] }`: `{ id, status: "pending"\|"running"\|"done"\|"failed", done, total, pages, bytes, error, options, createdAt, finishedAt }`, newest first |
| `POST /api/admin/events/:id/books` | `{ scope: "visible"\|"favorites"\|"souvenir", moments: string[], format: "a4-portrait"\|"a4-landscape"\|"a5-portrait"\|"a5-landscape"\|"square-21", bleed, captions, guestbook, coverPhotoId, locale }`, every field optional | `202 { book }`: written in the background. `404` when no published photo matches, `429` with 5 books already |
| `GET /api/admin/events/:id/books/:bookId` | | The PDF (`book-<slug>-<format>.pdf`); `404` until it is ready |
| `DELETE /api/admin/events/:id/books/:bookId` | | `{ ok }`: the book deleted, or stopped while it is written |
| `GET /api/admin/webhooks` | | Owners: `{ webhooks, deliveries }` |
| `POST /api/admin/webhooks` | `{ name, type: "ntfy"\|"discord"\|"slack"\|"json", url, kinds, secret?, enabled? }` | `201 { webhook }` |
| `PATCH /api/admin/webhooks/:id` / `DELETE` | same fields; empty `url` keeps it | `{ webhook }` / `{ ok }` |
| `POST /api/admin/webhooks/:id/test` | | `{ ok }`, or `502 { error: "webhook_failed", message }` |
| `GET /api/admin/backup[?download=1\|?light=1]` | | Owners: `{ files, bytes, estimated, storage, retentionDays, schedule, scheduleFromEnv, target, lastRun, nextRun, stored }`, or the backup ZIP. `files` and `bytes` list the whole storage; with `?light=1` they're estimated from the database instead (`estimated: true`: originals and voice notes), which skips that listing |
| `POST /api/admin/backup/restore` | the ZIP as the body | `{ ok, manifest }`; `400 { details: { file } }` if refused, with `file: "too_new"`, `version` and `current` for a backup made by a newer release than this one (nothing is changed) |
| `PUT /api/admin/backup/retention` | `{ days }`: 0, or 14 to 3650 | `{ retentionDays }` |
| `GET /api/admin/updates` | | Owners: `{ current, latest, available, checkEnabled, history, updater }` |
| `POST /api/admin/updates/check` | | `{ available }`, or `502` when GitHub can't be reached |
| `POST /api/admin/updates/apply` | `{ version, skipBackup? }` (the available version only) | `202 { job, backup }`; `409/502` if the backup or the updater fails |
| `GET /api/admin/stats[?eventId=]` | | Totals, time series, top guests; with `eventId`, `reactions: { total, top: [{ id, reactions, guestName }] }` (hearts on visible photos, the six most loved), `null` otherwise |
| `GET /api/admin/events/:id/messages?status=&moment=&before=&beforeId=` | | `{ messages, nextCursor, nextCursorId }`, paged like photos; `moment` as for photos, by when each message was written; each message carries `place`, the name of its place or null |
| `POST /api/admin/events/:id/messages` | `{ action: "approve"\|"hide"\|"delete", ids }` | `{ changed }` |
| `GET /api/admin/events/:id/messages/archive` | | ZIP: `guestbook.txt` and the voice notes |
| `GET /api/admin/events/:id/shares` | | `{ shares }` |
| `POST /api/admin/events/:id/shares` | `{ password?, label?, allowDownload?, favoritesOnly?, expiresInDays? }` | `201 { share, password }`; `password` is the generated one, else `null` |
| `DELETE /api/admin/events/:id/shares/:shareId` | | `{ ok }`, revoked |
| `GET /api/admin/events/:id/souvenir` | | `{ souvenir }`: `generatedAt`, `publishedAt`, `message`, `autoSend`, `size`, `videos`, `photos` (`PhotoDto` with `pinned` and `source`: `auto`\|`host`), `link` (`{ id, token, password, allowDownload, expiresAt, views }` or `null`), `delivery` (`{ contacts, waiting, pending, sent, failed }`: counts, never addresses), `mailConfigured`, `collectGuestEmails`, `defaults` |
| `POST /api/admin/events/:id/souvenir` | | `{ souvenir }`: the selection made (again); pinned photos keep their place, removed ones stay out |
| `PATCH /api/admin/events/:id/souvenir` | `{ message?, autoSend?, size?, videos? }` | `{ souvenir }`; `message` plain text, 500 characters at most; `size` 10–100; `autoSend: true` also turns `collectGuestEmails` on |
| `POST /api/admin/events/:id/souvenir/photos` | `{ ids }` (1–100) | `{ added, souvenir }`: visible photos of the event, added at the end, pinned; the album holds 100 photos at most, the rest are left out |
| `PATCH /api/admin/events/:id/souvenir/photos/:photoId` | `{ position }` (0 first) or `{ pinned }` | `{ souvenir }`; a moved photo is pinned |
| `DELETE /api/admin/events/:id/souvenir/photos/:photoId` | | `{ souvenir }`: out of the album, and out of the next selections |
| `POST /api/admin/events/:id/souvenir/publish` | `{ password?, includePassword?, allowDownload?, expiresInDays?, sendEmails?, resendNewLink? }` | `{ publishedNow, queued, souvenir }`: the link (created once; again only after it was revoked or expired; its settings default to the event's gallery-link ones) and one thank-you email per address that hasn't had it (`sendEmails`, on by default). When this call makes a new link, `resendNewLink` (off by default) also emails it to the addresses that had the old one, once per link. Emails still waiting with a revoked or expired link are dropped (on revoke, here, and again just before sending): their addresses count as not emailed, so `sendEmails` gives them the new link. `400 { details: { souvenir: "empty" } }` when the album shows no photo |
| `POST /api/admin/events/:id/end` | | `{ event, result }`; `400` if already ended |
| `GET /api/admin/mail` | | SMTP settings (never the password), alerts, queue |
| `PUT /api/admin/mail` | `{ smtp?, adminEmail?, alerts? }` | Same as `GET` |
| `POST /api/admin/mail/test` | `{ to? }` | `{ ok, to }`, or `502 { error: "smtp_failed", message }` |
| `POST /api/admin/mail/retry` | | `{ requeued, sent, failed }`: failed emails requeued, then the queue is processed |

Event fields: `name`, `description`, `eventDate` (`YYYY-MM-DD`), `accentColor`
(`#rrggbb`), `accessCode` (string to set, `null` to remove), `uploadsOpen`,
`uploadsCloseAt` (epoch ms or `null`), `moderation` (`post`|`pre`),
`captureMode` (`camera`|`picker`|`both`), `askGuestName`, `maxPhotosPerGuest`,
`defaultLocale` (`en`|`fr`|`it`|`es`|`de`|`null`), `collectGuestEmails`,
`notifyAdminSummary`, `emailGuestsGallery`, `galleryLinkDays` (0–3650),
`galleryLinkDownload`, `galleryMailIncludesPassword`, `galleryLinkFavorites`, `guestbookEnabled`, `guestbookVoice`, `guestbookInGallery`, `sharedAlbum` (`off`\|`during`\|`after`), `guestReactions` (on by default, applies while the album is shared), `guestCaptions` (on by default for new events), `challenges` (list of `{ id?, label }` or strings; ids are kept, new ones assigned), `wallStyle` (object, see `src/lib/wall.ts`), `frame` (`none`\|`print`\|`border`\|`stamp`\|`film`\|`gold`\|`night`\|`birthday`), `captureFilters`, `allowVideos`, `liveCamera`, `qrStyle` (object, see
`src/lib/qr/style.ts`), `guestPage` (object, see `src/lib/guestPage/style.ts`:
`enabled`, `preset`, `headingFont`, `bodyFont`, `align`, `imageMode`,
`focusX`, `focusY`, `onWall`, and `texts` keyed by `all` or a language, each
with `title`, `subtitle`, `welcome`, `button`, `cardAlt`; a text over its limit
is refused; `image` and `card` are set by their upload route only, and ignored
here).

Downloads: `archive`, `spots/qr`, `album` and `backup?download=1` take an optional
`dl=<token>` (8 to 40 letters or digits). The response then sets the cookie
`gr_dl_<token>`, readable by scripts: `ok` when the file starts, or the error
code (`unauthorized`, `not_found`, `rate_limited`…) when it is refused. A
refusal is then answered `204 No Content`, so the browser saves nothing; without
`dl` it keeps its usual status and JSON body. With `dl`, an archive with no
photos is refused (`not_found`) instead of sent empty. The admin uses it to say
a download is being prepared and to report a refusal; the file itself is
unchanged.

## Health

`GET /api/health` returns `200 {"status":"ok"}`, or `503` when the database
can't be read.
