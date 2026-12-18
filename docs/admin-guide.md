# Admin guide

Sign in at `/admin` with your email address and password: on a fresh
install, `ADMIN_EMAIL` and the password from `ADMIN_PASSWORD` (without
`ADMIN_EMAIL`, the username `admin`, until you add an address); otherwise the
address you were invited with, or the one an owner set for you, and your
password. The admin works on a phone, but it's most comfortable on a laptop.

## Dashboard

**Needs attention** comes first, when something does: events with photos
waiting for approval (each count opens them), events whose uploads close within
24 hours, and events happening today.

Then totals across every event: photos, guests who sent at least one photo,
page views, downloads, storage used and photos waiting for approval (a link to
the first event with some). Below: uploads per day over the last 30 days, the
five most active photographers, and the latest events. On a phone, the latest
events come before the figures. Views and downloads on the dashboard can lag
by up to 30 seconds; pending photos are always current.

## Events

**New event** asks for a name and nothing else; every other setting has a
default you can change later. Each event has its tabs: Photos, Guestbook
(once you turn it on), Games, Stats, Souvenir, QR & sharing, Guest page and Settings.

### Photos

The contact sheet of everything guests sent, newest first.

- Filter by **All**, **Pending**, **Visible**, **Hidden**, **Favorites**,
  **Most loved** (see *Hearts* below) or **Captions to approve** (see
  *Captions* below), by
  challenge when the event has some, by place when it has QR codes per table,
  and by moment once the event has a programme (see [Moments](#moments)).
  Each filter shows how many photos it holds.
- **To review** lists what the [automatic checks](#automatic-checks) flagged,
  for you only: filter it by reason (**Blurry**, **Too dark**,
  **Overexposed**, **Pocket shots**, **Duplicates**, **Nudity**), each with a
  count. Every flag says how sure the check is (a percentage on the tile and in
  the review), and a crown marks the photo to keep in each group of
  duplicates. Select photos, then **Keep** (the flags are dealt with; a photo
  that was set aside is shown), **Hide**, **Keep the best** (for each group a
  selected photo belongs to, the best photo is kept and the others are
  hidden, never deleted) or **Delete**. The review full size has **Keep** and
  **Keep the best** too. A flag never hides or deletes anything by itself.
- Tap photos to select them (shift-click selects a range), then **Approve**,
  **Hide**, **Favorite**, **Unfavorite** or **Delete** from the bar at the
  bottom. **Select all** takes every photo of the filter, loaded or not, up to
  5,000 (past that, the button reads **Select the first 5,000** and says so).
  Hidden photos disappear for the guest who took them too, and leave the live
  wall; deleted photos are removed from disk. Delete asks first; hiding
  visible photos and favorites can be undone from the notice.
- The ⤢ button on a photo (or a double-click, or Enter) reviews it full size, one at a
  time: **A** approves, **H** hides, **F** marks a favorite, **Delete**
  deletes (after confirming), ← and → move. After an action, the next photo
  comes up. Results and **Undo** show inside the review.
- On the sheet, the arrow keys move between photos, Space or **X** selects,
  and the same letters act on the selection (nothing selected: they do nothing,
  so a stray key changes no photo; Delete still asks first), with Escape to
  clear it. **Keyboard shortcuts** under the filters lists them.
- **Download** → **Download ZIP** gets every visible photo at full resolution, named
  `0001-camille-1a2b3c4d.jpg` so they sort in the order they were taken.
  When photos have approved captions, a `captions.csv` sits beside them: the
  file name (with its place's folder, when the ZIP has one per place), who
  took it and the caption, one line per photo (UTF-8, opens in any
  spreadsheet).
  The archive streams, so even a multi-gigabyte album starts downloading
  immediately.
- **Import photos** adds files from your computer, typically the
  photographer's: sent one by one at full quality (no compression in the
  browser), published at once, outside guest quotas and closing times, and
  credited to the name you give.
- **Favorites** are your picks, marked with a star. Under the Favorites filter,
  **Download the favorites** gets a "best of" ZIP, and a gallery link can show
  the favorites only. Guests never see which photos you picked.
- **Hearts** are the guests' picks: with the album shared (and *Guests can
  react with a heart* left on in **Settings → Guests**), guests tap ♥ on a
  photo, or double-tap it full size, to love it. Each photo shows its count
  in a corner, and the review says it too. **Most loved** (once a photo has a
  heart) lists the visible photos with hearts, most first. Hearts and
  favorites are separate: a heart never makes a favorite. A hidden photo's
  hearts stop counting (they come back if you approve it again); a deleted
  photo's go with it. Guests see how many hearts a photo has, never who gave
  them, and neither do you. The counts on the sheet are those of when the page
  loaded.
- **Captions** are a line guests write under their own photos ("Uncle Tom's
  speech"), with *Guests can add a caption* left on in **Settings → Guests**:
  right after taking a photo (a tap on the print that comes out of the camera,
  even while it waits for the network), or later from the photo full size.
  140 characters at most, plain text: links stay text, line breaks become
  spaces. A caption follows the moderation like photos do: with *Approve each
  photo first* it waits for you, and approving the photo approves the caption
  you saw with it (if the guest changed it in the meantime, the new one keeps
  waiting). Once uploads are closed or the event has ended, every change a
  guest makes waits for you, whatever the moderation: the album stays open to
  guests and gallery links long after the party, when nobody watches.
  A caption changed later, on a photo already approved, waits on its own:
  **Captions to approve** (once there is one) lists them, and the photo stays
  in the album meanwhile. A tile with a caption shows a speech bubble (filled
  when it waits); the review shows the caption under the photo with
  **Approve the caption**, **Hide the caption** (key **C**, undone from the
  notice that follows; **Show the caption** brings it back later), **Edit** and
  **Remove the caption** (asked first: it can't be undone). The photo itself
  doesn't change. A caption you hid, removed or wrote yourself is locked: the
  guest can't change it or write another on that photo. Guests see approved
  captions under the photos of the shared album and of gallery links, and
  their own while they wait.

#### Automatic checks

The server looks at every photo it receives, on its own, with no outside
service: the photo never leaves your server. **Settings → Uploads →
Automatic checks** says what each check does for this event:

| Check | Flags |
|---|---|
| Blurry photos | Much less sharp than the rest of the event (judged against the event's own photos: a dim party isn't flagged wholesale). |
| Too dark or overexposed | Nearly black, or burnt white. A dim dance floor with its lights isn't "too dark". |
| Pocket shots | Nearly uniform frames: the lens against a pocket, the table or a hand. They're reported as that alone, not as blurry and dark too. |
| Duplicates and bursts | Photos that repeat another (a burst, the same shot sent twice), grouped. The crown marks the one to keep: your favorite, else the one with the most hearts, else the sharpest. |
| Nudity | Possible nudity, from a small model run on the server (see below). Off by default. |

Each check is **Off**, **Flag** (the photo shows under **To review**, for you
only) or **Set aside** (it also waits as *pending* until you decide, even when
the event publishes photos at once). The first four flag by default and set
nothing aside; the nudity check is off. Guests never see a flag. A photo set
aside counts in the pending badge and in the *photos to approve* alert, like
any pending photo; approving it, or **Keep**, shows it.

The checks run when a photo arrives. The nudity check runs just after, in the
background, one photo at a time, and gives way to uploads: with it set to
**Set aside**, a new photo waits as pending until it ran (a second or two), so
guests never see a photo before it was checked. Photos already there when you
turn a check on show a **Analyse N existing photos** button under **To
review**; the progress shows next to it. Videos are not checked (their preview
image comes from the guest's phone, and a clip of the same table is no
duplicate): watch them as before.

The nudity check is NSFWJS's MobileNetV2 (MIT licence), shipped inside the
app (2.6 MB) and run by TensorFlow.js in WebAssembly, the same on a PC and a
Raspberry Pi. Nothing is downloaded, ever. It is right about nine times out
of ten: a flag to look at, not a verdict, and it can miss things. A photo
whose check fails stays set aside for you to decide. While it runs, the
check takes about 150 MB more memory, given back a minute after the last
photo; `NUDITY_DETECTION=false` turns it off for the whole server (see
[Configuration](configuration.md#uploads)).

### Guestbook

Turn it on in **Settings → Guestbook**: guests then find a card under their
photos to leave a few words, a voice note of up to 2 minutes recorded in the
browser, or both. Messages follow the event's moderation, like photos; a
guest sees and can delete only their own.

The **Guestbook** tab lists them with a player for each voice note. Select to
approve, hide or delete; **Download the guestbook** gets a ZIP with
`guestbook.txt` (every message, oldest first) and the voice notes, numbered to
match. *Show the messages behind gallery links* adds the approved ones under
the photos of every gallery link of the event (off by default: they were
written for you). The end-of-event summary counts them.

### Games

Three games for the party, on the guests' phones and on the live wall. Each is
off until you turn it on in the **Games** tab, and guests see nothing of a game
that is off: events made before the games don't change. The tab refreshes
every few seconds, so you can follow from your phone. **Reset** starts a game
over; it never deletes a photo.

Every game follows your moderation: only **published** photos count. A photo
waiting for approval counts once you approve it, and a photo you hide takes its
point back.

- **Challenge leaderboard** (needs [challenges](#settings)). Guests are ranked
  by the challenges they answered with a published photo: each challenge counts
  once per guest, however many photos answer it, and a tie goes to whoever got
  there first. Tables are ranked too when the event has
  [a QR code per table](#setting-up-tables): each guest and challenge counts
  once per table the photo was sent from. It takes turns on the wall; *Show it
  to guests too* adds the top five and the guest's own score to their page.
  **Privacy**: a guest who gave no name never appears in the guests' ranking
  (an anonymous line would say nothing to the room); their photos still count
  for their table, and they see their own score. Guests see names and scores
  only, never another guest's photos. A reset counts only the photos sent from
  then on.
- **Photo bingo** (needs 9 challenges for a 3 × 3 grid, 16 for 4 × 4). Each
  guest gets their own grid of the event's challenges, shuffled for them (two
  tables don't chase the same line) and the same on every visit. A cell fills
  when a published photo answers its challenge; one waiting for your approval
  shows a clock. A full row, column or diagonal is a bingo: the guest's grid
  lights the line up once (not with *reduce motion*), and the wall announces
  it with the guest's name, or "A guest" without one. A reset deals new grids,
  filled only by photos sent from then on, and forgets the bingos.
- **Photo of the night**. Turn it on, pick the photos (2 to 12): **your
  favorites** (the latest), the **most loved** (the guests' hearts), or **pick
  them** yourself, then **Start the vote**. Guests see those photos on their
  page, and only those (even when the album isn't shared), as thumbnails,
  never the originals, and vote once each. The wall shows the results live;
  guests don't see them until you **Close the vote**: then the winner shows on
  the wall and on every guest's page. A tie goes to the photo listed first.
  Only published photos can be picked, never videos; a photo you hide during
  the vote leaves it. Start a new vote any time after closing one; **Reset**
  removes the vote, its results and its winner.

One ballot per **guest session** (the browser's guest cookie), and only from a
session that was there when the vote opened: a guest who clears their cookies
or opens another browser afterwards can't simply vote again. A guest who
arrives later votes once they have been at the event for ten minutes and sent
a photo (still waiting for your approval counts); until then their phone says
the vote is for the guests who were there when it opened. An
[access code](#settings) keeps strangers out altogether. The photo booth
doesn't vote. Nobody, you included, can see who voted for what: the
server records that a session voted, through a keyed hash, and separately adds
one to the chosen photo's count. The guest's own choice is remembered on their
phone only.

**On the wall**, the games take a slide now and then in every layout (one in
four, one in two while a vote is open), between the photos: the vote's live
results, the winner once closed, the leaderboard, the bingos. A new bingo comes
as a banner at the top without stopping the photos. A wall with no game on
works exactly as before.

### Stats

Uploads over the event, page views, downloads, wrong access codes, top
photographers, and photos per challenge. The chart runs from the first upload
to the last: per hour when that fits in 72 hours (a party lasts a night, so
hours are the useful unit), per day otherwise, over the last 90 days of
uploads at most. Views that keep coming after the event count in the totals,
not in the chart. **Show as a table** lists the same numbers. With hearts on,
**Most loved** gives the guests' hearts on visible photos in all and the six
photos with the most.

### Souvenir

A best of the event, ready when it ends, for the hosts to look over before any
guest sees it.

**How the photos are chosen.** Only visible photos count: never a pending or
hidden one. Each photo gets a score:

- a **favorite** of yours: +10, so your picks come first;
- the guests' **hearts**: up to +4, the most loved photo getting the most (on a
  log scale: the tenth heart adds less than the first);
- **sharpness**, from the photo analysis: up to +2 for the sharpest photos of
  the event, −3 for one under the blur threshold (*Settings → Photos*); a photo
  without analysis counts as average;
- a video, when videos are allowed: −0.5.

A **burst** (photos the analysis found near-identical) gives one photo, its
best. The photos are then picked one by one, the best first, each guest, place
(QR code per table) and moment of the event already in the album making the
next photo from them a little less likely, so the album isn't one table's
night. No guest gives more than a quarter of the album, no place more than a
third, unless there aren't enough photos otherwise. The same photos always give
the same album. It reads in the order the photos were taken.

**Your edits.** **Add photos** puts any visible photo in (100 photos at most
in the album); the arrows move a
photo; the pin keeps it in its place; the cross takes it out. Photos you add,
move or pin keep their place when the selection is made again (**Make it
again**), and photos you removed stay out until you add them. **Album
settings**: a word for the guests (at the top of the album and in the email),
how many photos to propose (10 to 100, 40 by default), and whether videos may
be in it.

**When it's made.** On its own when the event ends (the scheduled closing time
or **End the event now**), or whenever you click **Make the selection**. Events
that ended before the update don't get one on their own: make it from the tab.

**Publishing.** Nothing reaches the guests before you click **Publish**. It
creates a gallery link to these photos only (a password, yours or generated;
downloads and expiry from *Settings → After the event*, which you can change in
the dialog) and emails the guests who left their address (see below) one
thank-you each, in their language: the event's name, your word, the link, its
password if you choose, and a link to delete their address. No address gets it
twice: publishing again only writes to guests who left their address since.
The tab then shows the link and its password (you can read it again, unlike
other gallery links), its views, and how many emails were sent, wait or failed:
never the addresses. Without an email server, the emails wait and you share the
link yourself. Revoking the link (*QR & sharing*) closes the album; **Make a new
link** publishes a new one, and *Email the new link to the guests who had the
old one* (off by default) sends it to them, once per link: without it, they
keep the dead link. Emails still waiting to leave when you revoke the link (or
when it expires) are never sent with it: those guests count as not emailed,
and the next publish writes to them with the new link. A photo hidden after publishing leaves the album at
once. Webhooks subscribed to *A souvenir album was published* hear of it, with
the number of photos and emails, never an address or the link.

**Send it on its own** (*Publish and send it on its own when the event ends*,
off by default): at the end, the album is published as proposed, with the
gallery-link settings of the event, and the emails go out. Turning it on also
lets guests leave their email.

**Guests' email.** With *Let guests leave their email to get the album* on
(*Settings → After the event*), the guest page asks for an address, marked
optional. The same address serves the end-of-event gallery email and the
souvenir album; a guest gives it once. The souvenir page shows the guests'
names and captions as the event does (visible captions only), the hearts
while the event shows them, a slideshow, and **Download all photos** when the
link allows downloads.

### QR & sharing

The tab follows the event's life, in four sections: **Invite guests** (the
link, the QR codes, the poster, the photo booth), **During the event** (the
live wall, ending the event), **After the event** (gallery links, the ZIP, the
photo book, the slideshow video, sending to the cloud) and **Careful**
(a new link). An outline beside the page jumps between them; on a phone or a
tablet, a *Jump to* picker under the top bar does the same. Once the event has
ended, *After the event* comes first the next time you open the tab; ending it
from here keeps the page as it is, with the result (and the gallery password,
shown only this once) in view.

Downloads that take a while (the ZIP, a backup) say
they're preparing, then *Download started* once the file comes. The button
can't be pressed again in between, so a double click never makes the server
prepare the file twice. If the server refuses (no photos, another file being
made, your session ended), the reason shows under the button and nothing is
saved. If nothing comes after 45 seconds (10 minutes for a backup, which is
gathered before it starts), the button frees itself: if no file arrived, try
again.

- **Guest link**: the address behind the QR code, to paste in a message.
- **QR code design**: presets, colors, dot and corner shapes, margin, a logo in
  the middle and a caption. The preview is the exact file you download, as PNG
  (512 to 4096 px) or SVG. Remember to **Save design** before downloading: the
  button then reads *Design saved* until the next change. On a phone or a
  tablet the controls fold behind **Customize the design**.
- **QR codes per table**: one code per table or place ("Table 5", "Dance
  floor", "Town hall"), with the same design and the place's name as its
  caption, to know where the photos come from. See
  [Setting up tables](#setting-up-tables) below.
- **Photo booth**: a link to open on a tablet on a stand. It shows the live
  front camera full screen, one big button and a 3-2-1 countdown; the photo
  goes into the album with the event's frame, is shown for five seconds, and
  the booth is ready for the next group. It keeps the screen on, has no
  per-guest limit, and needs HTTPS for the camera. *New link* replaces it (the
  booth set up with the old one stops), *Turn off* disables it.
- **Printable poster**: an A4 card with the event name, date and QR code.
- **All the photos**: one ZIP at full size, of the visible photos, the
  favorites, or everything including pending and hidden photos. The same
  archive as the *Download* menu of the *Photos* tab. Once the event has
  moments, **One folder per moment** puts each moment's photos in its own
  folder (`01-ceremony/`, `02-dinner/`…), the others in a folder of their own.
- **Photo book**: a PDF ready for a print shop. See [Photo book](#photo-book)
  below.
- **Slideshow video**: an MP4 of the visible photos (or the favorites) in the
  order they were taken, with a title card, slow zooms and crossfades, 16:9 or
  9:16 for stories, 2 to 8 seconds per photo, up to 300 photos, and your own
  music if you add a file (cut and faded out at the end). It is made in your
  browser (WebCodecs, any recent Chrome, Edge, Safari or Firefox), so the server
  needs no video encoder: keep the tab open while the progress bar runs.
  Photos far from the video's shape are shown whole on a blurred backdrop
  instead of being cropped.
- **Send to your photo library** (owners, once Immich or a Nextcloud is set
  up in *Settings → Data*): per destination, **Send to Immich** or **Send to
  Nextcloud / WebDAV**, the album (created or reused) or folder, all published
  photos or the favorites only, videos or not, and **Send new photos
  automatically**. **Send now** catches up: every published photo not sent yet,
  and the failed ones again. The card shows how many were sent, are waiting and
  failed, with the last error. Photos waiting for approval or hidden never
  leave; a photo hidden or deleted after it was sent stays in the library,
  nothing is ever deleted there. Details: [Photo library sync](photo-library.md).
- **Live wall**: a full-screen slideshow for a projector or a TV. New photos
  jump the queue and appear within five seconds; in between, it cycles through
  the latest ones. Only visible photos are shown, so with *Approve each photo
  first* nothing reaches the screen until you approve it. With a
  [game](#games) on, its panels take turns with the photos. Its settings:

  | Setting | What it does |
  |---|---|
  | Layout | **One print** at a time, a **mosaic** (the newest big, four around it) or a **grid** of fifteen |
  | Seconds per step | 3 to 30 |
  | Show who took each photo / the challenge | Captions under each photo |
  | Show the QR code in a corner | So the room keeps joining |
  | Show the guest link | On by default: the address in the top-right, hidden while the QR code is shown |
  | Favorites only | Only the photos you starred |
  | Show guestbook messages | Approved text messages: between photos in *One print*, along the bottom otherwise |
  | Show the guests' hearts | Off by default. A small ♥ and the count on photos with hearts (on the print's border in *One print*, in a corner otherwise), updated with each refresh. Nothing else changes: the order stays the same |
  | Show the guests' captions | Off by default. Approved captions, in italics: on the print's border in *One print*, over the photo otherwise, two lines at most. None while *Guests can add a caption* is off. A caption you hide or remove leaves the wall at its next refresh |
  | Show the place (table) under each photo | Off by default, shown once the event has places: the place after the caption |
  | Show the moment going on | Off by default, shown once the event has moments: the name of the moment under way ("Dinner") next to the event's name, from the programme's times |

  An open wall picks up setting changes within 20 seconds, no reload needed.
- **Generate a new link**: changes the address. The old QR code stops working
  at once, for everyone. Use it if the code leaked. The places keep their
  codes, but their printed cards carry the old address too: print them again.

#### Setting up tables

Under **QR codes per table**:

1. Type how many tables you have in **Numbered tables** and press **Add
   tables 1 to N**: it adds "Table 1", "Table 2"… at the end of the list,
   skipping names already there. Add other places by name ("Terrace",
   "Photo corner", "After-party"), up to 100 per event.
2. Put them in order with the arrows (the photo filter, the stats and the
   printed cards follow it), rename one with the pencil (its code stays the
   same, so a card already printed keeps working), or delete it.
3. **Print card** opens that place's A4 card: the event's name, the place's
   name, its own QR code and the address to type. **Print all the cards**
   opens one per page, to print in one go (or save as PDF from the print
   dialog); **All the QR codes (ZIP)** gets every code as a PNG, named
   `01-table-1.png`… for a print shop, and the arrow next to each place gets
   one code alone, as PNG or SVG.

A place's code is the guest link plus a short random code (`?at=…`); the
place's name is never in the address. What follows:

- A guest who scans a table's code is at that table: the page says so, and
  every photo, video and guestbook message they send from that phone carries
  it, even after reopening the page from the plain link. Scanning another
  table's code moves them there. An unknown or deleted code opens the album
  as the plain link does, never an error.
- The photo booth's photos have no place: the booth serves the whole room.
- **Photos**: the *Place* filter lists every place with its number of photos
  (hidden ones aside), and **No place** for photos sent from the main code or
  a deleted place. Each photo's place shows on its tile and in the review.
- **Guestbook**: each message shows the place it was written from.
- **Stats**: **Photos per place**, hidden photos aside like the other counts,
  with a *No place* line.
- **All the photos**: *One folder per place* puts each place's photos in its
  own folder of the ZIP, and the rest in *No place*.
- **Live wall**: *Show the place (table) under each photo* adds it to the
  caption ("Camille · Table 4"). Off by default.
- Deleting a place keeps its photos and messages, under *No place*. A
  duplicated event gets the same places, in the same order, with new codes.

#### Photo book

**Photo book (PDF)** writes a book ready for a print shop, from:

- **All published** photos, the **Favorites**, or the **Souvenir album**;
- and, once the event has [moments](#moments), the moments to include (all
  ticked at first; *Other moments* holds the photos taken outside the
  programme).

Videos, pending and hidden photos are never in it. The options:

| Option | What it does |
|---|---|
| Format | A4 or A5, portrait or landscape, or a 21 × 21 cm square |
| Cover photo | *Auto* (the book's first favorite, or its first photo) or one of the favorites |
| Names and captions | On by default. Who took each photo, and its approved caption, in small type under it |
| 3 mm bleed | For a print shop that prints to the edge: the pages are 3 mm larger on every side, the cover's color runs past the cut, and each page carries its trim size (`TrimBox`) |
| Guestbook pages | Shown when the event has messages. The approved written messages, after the photos (voice notes can't print) |

The book opens on a cover in the event's color (its name, date and number of
photos, around the cover photo), then a title page per moment (its name, times
and number of photos) followed by its photos in the order they were taken, 1
to 4 per page, the arrangement changing from page to page with the photos'
shapes. Photos are never cropped: each keeps its own shape. They're embedded
at about 300 dpi at the size they're printed, and the typeface (Bricolage
Grotesque, under the SIL Open Font License) is embedded too, so a print shop
has nothing to substitute. Pages are numbered.

The book is written on the server in the background, one photo at a time: the
card shows its progress, and you can leave the page meanwhile. A large album
(2,000 photos) takes a few minutes and keeps the server's memory low. Then
**Download** gets the PDF; **Delete the book** removes it from the server (a
book being written is stopped). An event keeps up to 5 books, written one at a
time. Books are stored with the photos (on disk or in S3), are left out of
backups (they can be made again), and are deleted with the event.

### Moments

In **Settings → Programme**, list the moments of the event: a name ("Ceremony",
"Cocktail", "Dinner", "Party"), a day, a start time and, if you like, an end
time. **Start from a typical day** fills four examples to rename. Up to 20
moments.

- Without an end, a moment lasts until the next one starts; the last one lasts
  12 hours at most. An end before the start is the next day's ("23:00 to
  03:00"). When two moments overlap, the later one wins from its start.
- The times are read in the **Time zone** below the list. A new programme
  starts with your device's zone; *(this server's)* marks the server's own
  (`TZ`, UTC in the Docker image unless you set it).
- Each photo, video and guestbook message falls into the moment of **when it
  was taken**: the date the camera wrote into the photo (EXIF) when there is
  one that makes sense (after 2005, and not after it was sent), otherwise when
  it was sent. Only that date is read from the photo; the rest of the
  metadata is still removed. A camera date without its own time zone is read
  in the event's zone.
- Each moment shows how many photos it holds, and how many fall outside the
  programme. Change the programme at any time: photos are sorted again at
  once, since nothing is stored on them but their date.

Until you add a moment nothing changes anywhere. Once there is a programme:

- **Photos** tab: a moment filter (with *Other moments*), with counts.
- **Guestbook** tab: a moment filter, messages sorted by when they were written.
- **Guests** (shared album), **gallery links** and the **souvenir album**: a row
  of moment chips above the photos to show one moment at a time.
- **All the photos** (ZIP): *One folder per moment*.
- **Live wall**: *Show the moment going on*, off by default.
- **Photo book**: a section per moment, and the choice of moments (its
  guestbook pages then keep the messages of those moments).

Removing every moment turns all of this off again.

### Guest page

Off by default: until you turn on **Use a custom guest page**, guests see the
standard page, and an event created before this tab existed looks exactly as it
did. Prepare everything first: the preview beside the form shows the page on a
phone, in the light and the dark theme, with your unsaved changes (one phone at
a time on a narrow screen, with a switch). **Save** applies the settings;
pictures are saved as soon as they're uploaded.

Turned on, it applies to the guest page, its access code and name screens, the
shared album, gallery links and the souvenir album, and, if you ask, the live
wall.

| Setting | What it does |
|---|---|
| Style | **Elegant**, **Festive**, **Minimal** or **Romantic**: a starting point that sets the fonts, the alignment and where the picture goes. Your texts and pictures stay. Change any of those afterwards and the style shows as unselected. |
| Picture | A photo of the place or of you (JPEG, PNG, WebP, HEIC, AVIF, 15 MB at most). **Behind the page**, under a veil, or **Above the title**, as a banner. The two position sliders choose which part stays in view when it's cropped. |
| Fonts | A title font and a text font from a short list (Playfair Display, Cormorant Garamond, Fraunces, Lora, Great Vibes, Pacifico, Nunito, Josefin Sans), or the app's own. Script faces are for titles only. |
| Alignment | Left, or centered. |
| Texts | **Title** (instead of the event name), **Subtitle** (a line under it), **Welcome message** (instead of the event's welcome message; web addresses become links), **Button text** (the page's main button), **Invitation description** (once there's an invitation). Plain text only, with a limit per field (80, 160, 600, 32 and 200 characters). |
| Language | **All languages**, or one of them: a text written for a language replaces the *All languages* one for guests in that language. An empty field keeps the standard text, translated as usual. |
| Invitation | An image of your invitation at the top of the guest page, shown whole, like a print. Write its description: it's what guests using a screen reader hear. |
| Live wall | **Also on the live wall**: the wall takes the title font and the picture, under a dark veil. |

**Readable whatever the picture.** Behind the page, the picture gets a veil of
the page's own paper color, just opaque enough for every text to keep a
contrast of 4.5:1 (WCAG AA) against the picture's darkest spot in the light
theme and its brightest in the dark one. It's computed when you upload the
picture; the tab says how strong it is in each theme.

**Light for phones.** Pictures are converted to AVIF and WebP at the widths a
phone or a screen asks for (480 to 1920 pixels, never wider than the
original), without their metadata; each guest downloads one. Fonts are part
of the app (open licenses, served by your instance, never by a font service)
and a phone only downloads the ones the page uses. The page itself sends no
more JavaScript than the standard one.

**Who sees the pictures.** Anyone with the event's link, like its name and
logo: the access code screen shows them too, so don't use a photo you'd keep
private. Behind a gallery link, only once its password is entered. While the
custom page is off, only you (and the event's other hosts) see them, in the
preview. They're stored with the event's photos (on disk or in your bucket),
duplicated with it, included in backups and deleted with it.

### Settings

The outline beside the form jumps between sections; on a phone, the *Jump to*
picker under the top bar does. A value the event can't take (a one-letter name,
a 3-character access code) is pointed out before anything is sent: the field
says why in your language and takes the focus, and the save bar counts the
fields left to fix (*2 fields need attention*, a button that leads to the
first).

Leaving a form with unsaved changes asks first, here and in every settings
page: another tab, the top bar, the settings menu or signing out opens *Leave
without saving?* (**Stay** or **Discard changes**). Closing or reloading the
browser tab gets the browser's own warning. The browser's back button isn't
caught: save before using it.

| Section | Setting | What it does |
|---|---|---|
| Event | Name, welcome message, date, accent color | What guests see at the top of their page. The color tints the camera and the buttons; the text on it adjusts automatically. |
| Access | Access code | Optional, 6+ characters. Guests type it once. Leave empty to let the QR code alone grant access. |
| Uploads | Accept uploads | Turn uploads off at any time; guests keep their own photos. |
| | Close uploads automatically at | For example the morning after. |
| | Capture mode | Camera only (the default), library only, or both. |
| | Photos per guest | 0 for no limit. Guests see a counter of photos left. |
| | Accept videos | Off by default. Guests can then film or pick short clips (60 seconds and 200 MB at most, see `MAX_VIDEO_SECONDS` and `MAX_VIDEO_MB`), which count toward their photo limit. Videos are kept as filmed: each one weighs as much as dozens of photos. With moderation on, watch each pending video (▶ on its tile) before approving it: approving a selection skips the ones you haven't watched. |
| | Open the camera on arrival | Off by default. See [Camera on arrival](#camera-on-arrival) below. Not shown in library-only mode. |
| | Moderation | Publish immediately and hide later, or approve each photo first. |
| Guests | Album language | Automatic (each guest's phone) or one fixed language. Guests can still switch. |
| | Guests see each other's photos | No (the default: each guest sees only their own), yes during and after the event, or yes once it is over. Guests then get a *The whole album* tab with the approved photos, in screen size: pending and hidden photos and the originals stay yours. |
| | Guests can react with a heart | On by default; shown once the album is shared. Guests tap ♥ on a photo (or double-tap it full size) and see how many hearts each photo has, never who gave them. Only approved photos take hearts, and closing uploads doesn't stop them: guests keep browsing the album afterwards. See *Hearts* under [Photos](#photos). |
| | Guests can add a caption | On by default for new events (events created before the update start with it off). A line under their own photos, 140 characters, plain text, following the moderation above. Off, guests can't write one and see none (the live wall and gallery links neither); you keep them in the admin and the ZIP. See *Captions* under [Photos](#photos). |
| | Ask guests for their name | Shown next to their photos in the admin and on the live wall. |
| Look | Frame | **Instant print** (white border, event name and date below, logo), **Event color** (a border in the accent color with the name), **Logo stamp** in a corner, **Film strip** (dark border with sprocket holes), **Gold** (a warm border with the name), **Night** (a dark border with the name), or **Birthday** (a dark border with a champagne line, corner marks, and the name and date). Drawn on the phone before sending. |
| | Let guests pick a filter | Black & white, warm, vintage or vivid, chosen above the shutter. Frames and filters are part of the photo sent: the original isn't kept. Phones that can't decode a format in the browser (rare) send it plain. |
| Challenges | List of prompts | Up to 30 photo ideas ("The dance floor", "The couple with a stranger"). Guests pick one above the shutter and see which ones they already did. Renaming a challenge keeps its photos; removing it keeps them too, untagged in the filter. |

| After the event | Let guests leave their email to get the album | Adds a card on the guest page. Opt-in; addresses are deleted with the event. |
| | Email me a summary when uploads close | Photos, photographers, views, what's still pending. |
| | Email guests a gallery link when uploads close | One password-protected link for the event, sent to every address once. |
| | Link valid for (days) | 0 for a link that never expires. |
| | Guests can download the photos from the link | Off: the link shows photos but not originals or the ZIP. |
| | Only send the favorites | The link shows the photos you starred instead of the whole album. Star them before the event ends. |
| | Put the password in the email | Off: guests get the link only, and the password reaches you (summary email and the *End the event* card) so you can pass it on yourself. A forwarded email then isn't enough. |

#### Camera on arrival

Browsers only open the phone's camera app when the guest taps something, so
by default guests land on the event page and tap the shutter to open it. With
**Open the camera on arrival**, the page shows the camera itself as soon as it
opens: a live picture, a big shutter, and a button to switch between the back
and front cameras. The browser asks once for camera access (Chrome remembers
the answer; Safari on iPhone may ask again on a later visit).

| | Phone's camera app (off, the default) | Camera on arrival (on) |
|---|---|---|
| After scanning | One tap on the shutter | The camera is already there |
| Photo quality | The phone's best: full resolution, HDR, night mode, zoom, flash, tap to focus | A frame of the live picture, cropped to the 3:4 preview: up to about 3200 px on the long side when the phone allows (often 1920 or less), no flash or night mode |
| Permission prompt | None | Once, on arrival |
| Videos | Recorded by the camera app | Recorded by the camera app (the **Record a video** button stays) |

Photos taken in the page go through the same road as the others: filter,
frame, compression, the per-guest limit and challenges, and no location data
(a picture drawn in the page has none to begin with). The photo is what the
preview showed: always a portrait 3:4, even with the phone held sideways
(the camera app takes landscape photos too). With the front camera the preview is mirrored,
like a mirror, but the photo is not, as in the phones' own camera apps, so
text reads the right way. Nothing from the camera is sent until the guest
presses the shutter, and a page opened in a background tab waits to be shown
before it opens the camera.

Guests are never stuck with it. A **Use the camera app** button is always under
the shutter, and the choice is remembered on that phone. The page falls back to
the camera app on its own, saying why, when the guest refuses camera access,
when another app holds the camera, on browsers that can't show a camera in a
page (some in-app browsers, very old ones), and when the site isn't on
**HTTPS** (an address like `http://192.168.1.20:3000` on the local network:
browsers only open cameras on HTTPS or `localhost`). The camera is released
whenever the guest switches apps, locks the phone or leaves the page. The
**Choose from library** button stays in *Camera and library* mode.

Turn it on when getting the camera up fast matters more than every photo's
sharpness, a party where guests shoot quickly. Leave it off for an event where
guests take fewer, better photos, or to avoid any permission prompt.

#### Find my photos

Guests take a selfie and see the album's photos they appear in. The section
only shows when the server's administrator allows it (`FACE_SEARCH=true`, see
[Configuration](configuration.md#find-my-photos)), and it is **off** for every
event until you turn it on.

Faces are **biometric data**: under the GDPR (article 9), recognising people
from their face takes their explicit consent. As the hosts, you take
responsibility for it. **Turn on…** lists what that means and asks you to tick
*I have informed the guests, and I take responsibility for their consent*:

- Tell your guests before the event (invitation, website) and on site (a
  poster) that the photos are analysed for this, how, and for how long. Use
  the text below as a start.
- Rely on their explicit consent, and leave out the guests who object: hide
  the photos they ask you to, or turn the search off.
- Answer their questions and requests.

Guestroll takes care of the rest:

- Faces are analysed on this server only, and nothing is sent anywhere.
- Guests see a **Find photos of me** card, and a consent box they must tick
  themselves before taking a selfie. Saying no changes nothing else.
- Selfies are never stored.
- The faces' descriptions are kept apart from the album: never in backups,
  ZIPs, gallery links or the API. They are deleted `FACE_SEARCH_KEEP_DAYS`
  days after the event ends (7 by default), or at once when you turn the
  search off. See [Security](security.md#find-my-photos).

How it works, once on:

- **Only the shared album.** Guests can only find photos they could already
  see in *The whole album*: approved photos, never videos. With the album not
  shared, nothing is analysed and guests don't see the card. With *once it is
  over*, guests search after the event.
- **New photos only, unless you ask.** Photos sent after you turn it on are
  analysed in the background as they arrive or are approved. The ones sent
  before are left out, since your guests may not have been told yet. Once
  they have been, **Analyse them too** covers them.
- **Status.** The section counts the photos analysed and the faces found, and
  gives the date the face data will be deleted.
- **Leaving someone out.** Hiding a photo removes its faces at once. A guest
  who doesn't want to be found asks you; you hide the photos concerned.
- **Cautious matching.** Guestroll would rather miss a photo than show
  someone else's. Faces that are small, blurred, turned away or hidden are
  often missed, and guests are told so.

**Turn off** deletes every face description of the event at once.

Under **Information for your guests**, a text ready to copy, with your event's
name and the deletion delay. Fill in your contact details. In English:

> **Find your photos with a selfie**
>
> At *[event]*, the guests' photos are gathered in an online album. If you
> wish, you can find the photos you appear in by taking a selfie in the album.
>
> How it works: your selfie is turned into a numerical description of your
> face and compared with the faces in the album's photos, which are analysed
> the same way.
>
> Your choice: it's optional, and only happens once you tick the consent box
> before your selfie (legal basis: your explicit consent, article 9(2)(a)
> GDPR). Saying no changes nothing else.
>
> Your data: everything happens on the album's own server, and nothing is
> passed on to anyone. Your selfie is never stored. The descriptions of the
> faces in the photos are deleted 7 days after the event at the latest.
>
> Your rights: you can withdraw your consent or object at any time. If you
> don't want the photos you appear in to be analysed, tell us and we'll leave
> them out. Contact: *[your name and email]*.

The admin gives it in the language you use it in (English, French, Italian,
Spanish or German).

### Gallery links

In **QR & sharing**, *Gallery links* creates private links to the visible
photos of the event: for family who weren't there, or for guests afterwards.
Each link has its own password (yours, or a generated one shown **once**), an
optional expiry, a downloads switch, the whole album or the favorites only,
and a view counter. **Revoke** cuts it off
at once, even for someone who already opened it. A gallery link never lets
anyone upload, and never shows pending or hidden photos.

### End the event

Uploads end on their own at the scheduled closing time; the end-of-event emails
then go out within a minute. **End the event now** does it immediately. It runs
once per event: ending again does nothing.

**Duplicate this event** (owners): a new event with the same settings,
colors, QR code design, logo, challenges and organizers, ready for next year.
No photos, messages or links come along, and it gets its own QR code: the old
one keeps pointing at the old event.

**Danger zone**: deleting an event removes every photo from disk. Type the
event name to confirm.

## Settings

With single sign-on set up (see [Configuration](configuration.md#single-sign-on)),
the sign-in page also offers *Sign in with …*.

Settings are split into five areas, listed on the left (a row of tabs on a
phone). An area that needs your attention says so in the list: two-step
verification off, no automatic backups, no email server, an update waiting.
Organizers only see **Your account**.

### Your account

- **Profile**: display name, and your email address: the one you sign in
  with, where *your* events' summaries and alerts also go. Changing it asks
  for your current password (an account created by single sign-on, which has
  none, must have signed in through it in the last 10 minutes instead). With
  email set up, the new address gets a link, valid 24 hours: it becomes your
  sign-in address only once you open it and press *Confirm this address*;
  until then you sign in as before, the page shows it as waiting (*Cancel*
  drops it), and your current address is told. Without email set up, an
  organizer asks an owner to set it in **Team**; an owner sets their own
  directly. Owners set others' addresses in **Team** (not their own: that is
  done here).
  An account made before sign-in moved to the email (0.8 and older) may have
  none yet: it keeps signing in with its username, typed in the email field,
  and is asked to add an address after signing in (*Later* puts it off until
  the next visit, a line under the navigation stays). Once the address is
  added, it is the only way in with a password.
- **Password**: changing it signs out your other sessions. Not available for
  the account set by `ADMIN_PASSWORD`: change the variable and restart instead.
- **Two-step verification**: scan the QR code with an authenticator app,
  type the code, and keep the ten recovery codes shown once. Every sign-in then
  asks for a code after the password. Lost your phone? Sign in with a recovery
  code, or ask an owner to reset it from **Team**.
- **Language and theme** for your own browser.

### Team (owners)

**Invite by email**: enter an address, a role and, for an organizer, their
events. They get a link, valid once for 7 days, and pick their own password;
they're signed in right away, and sign in with that address from then on. An
address another account already uses can't be invited. Without email set up, the link is shown
for you to send another way. Pending invitations are listed with their expiry,
and can be revoked.

Or add people directly and pick their role.

| Role | Can |
|---|---|
| Owner | Everything: every event, creating and deleting events, accounts, email, alerts |
| Organizer | Only the events assigned to them: photos and moderation, settings, QR code, gallery links, live wall, ending the event. Not deleting it. |

Each account needs its own email address, which it signs in with: an address
another account uses is refused. An account still without one (made with
0.8 or older) shows *no email yet, signs in as …* in the list; give it one by editing
it. A new account gets a generated password, shown once for you to pass on.
*New password* generates another one and signs the person out; *Delete*
ends their access at once. The last owner can't be demoted or deleted.

### Notifications (owners)

- **Email**: SMTP server (or read-only when set by `SMTP_HOST`), where alerts
  go, and a **Send a test email** button that shows the server's answer.
- **Alerts**, each switchable: photos waiting for approval (at most every 30
  minutes, only when the count grows), an event's end summary, 10+ wrong admin
  passwords within 15 minutes (at most hourly), disk 90% full (at most daily).
- **Recent emails** with their state. Failed ones can be retried. Guests'
  emails (the gallery link, the souvenir album) show `•••` instead of the
  address.
- **Webhooks**: the same alerts on your phone or in a chat, whatever
  the email settings. Up to 10, each with its own choice of alerts (event
  ended, souvenir album published, photos waiting, new guestbook message,
  failed sign-ins, storage). The JSON `kind` of a published souvenir album is
  `souvenir_published`, with `data: { photos, emailed }`: never an address,
  the link or its password.

  | Service | URL | What arrives |
  |---|---|---|
  | ntfy | a topic on ntfy.sh or your own server | A push notification that opens the admin page |
  | Discord | channel settings → Integrations → Webhooks | An embed (mentions disabled) |
  | Slack | an Incoming Webhook | A message with a link |
  | JSON | anything: Home Assistant, n8n, your script | `{ format, app, kind, title, message, url, event, data, sentAt }`, signed when you set a secret (`X-Guestroll-Signature`, and `X-Guestroll-Signature-Timestamped` with `X-Guestroll-Timestamp` against replays: see [Verifying a JSON webhook](security.md#verifying-a-json-webhook)) |

  **Test** sends a notice right away and shows the service's answer. Real
  alerts go through a queue retried like emails (1, 5, 15 minutes, 1 and 6
  hours); the last deliveries are listed under the webhooks.

### Data (owners)

- **Backup**: download a backup of everything (see
  [Deployment](deployment.md#backups)).
- **Automatic backups**: every night, every 6 hours, weekly, or any cron
  expression, to a folder or an S3 bucket with the newest N kept, each listed
  with download and restore buttons. **Back up now** runs one at once.
- **Restore** a backup file.
- **Delete ended events**: with a number of days (14 or more), an event is
  deleted that long after it ended, photos and messages included; its hosts
  get an email a week before, and the date shows on the event's *QR & sharing*
  tab. Events that never ended (no closing time, never ended by hand) are kept.

- **Cloud export**: a Nextcloud, ownCloud, Synology, kDrive or any WebDAV
  folder (address, username, an app password, a folder). **Test the
  connection** tries it. Each event's album then goes into its own subfolder,
  named after its date and name, with the originals named like in the ZIP:
  from the event's *QR & sharing* tab (*Send the album*, with its progress),
  or on its own when the event ends if you turn that on. The transfer runs in
  the background; sending again updates the folder.
- **Photo library**: an Immich server (its address and an API key) and a
  Nextcloud or any WebDAV folder (address, username, app password, folder),
  each with **Test the connection**. Addresses on your local network work.
  Each event then sends its photos there as they are published, once you turn
  it on from its *QR & sharing* tab. Step-by-step setup:
  [Photo library sync](photo-library.md).

### System (owners)

- **Updates**: the version you run, the newest one with its release
  notes, **Check now**, and, with the updater container, **Update to X.Y.Z**:
  a backup, the new image, a health check, the old one back if anything goes
  wrong. The history lists every update and the database migrations it
  applied. A line under the navigation tells owners when a version is out.
- **About**: version, default language, photo storage, largest photo
  accepted, public address and time zone of the instance.
- **Analytics**: count visits with your own Matomo, Plausible or Umami. Pick
  the tool, its address (`https://stats.example.com`), the site's identifier
  in it (Matomo's site ID, Umami's website ID, or the domain set in
  Plausible) and which pages are counted: the home page, the admin pages,
  the guests' pages. The tracker only gets placeholder addresses and titles
  (`/e/:event`, *Guestroll – event*), never an event's name, a link or a
  person, and never runs on the photo booth, the live wall or the poster (see
  [Security](security.md#web-analytics)). To check it, save, open the home
  page in a private window and watch the tool's real-time view; a browser
  with Do Not Track, Global Privacy Control or an ad blocker isn't counted.
  Set with the `ANALYTICS_*` variables, the section is read-only (see
  [Configuration](configuration.md#analytics)). Not shown in a public demo.
- **Anonymous statistics**: on by default. **Share anonymous statistics**
  lets the instance tell Guestroll's maintainer, once a day, that it exists:
  a random identifier, its version, its processor type (`amd64`, `arm64` or
  `other`) and a few coarse usage indications: Docker or not, whether the
  updater, S3 storage, email, SSO and scheduled backups are configured, and
  the number of events as a range (0, 1–5, 6–20, 21+). Nothing about the
  content of your events, photos or guests. The section shows
  the request as sent. Turning it off deletes the identifier on the instance
  (pings already received stay on the receiving service until their 400 days
  are over) and is remembered, upgrades included; turning it on again makes a
  new one. The dashboard tells owners once, at its end: **See the details**
  opens this section, **Turn off** turns it off in one click, **OK** keeps it
  on; it doesn't come back either way, until what is sent changes. Set with `ANONYMOUS_STATS`, the switch is
  read-only (see [Security](security.md#anonymous-statistics) and
  [Configuration](configuration.md#anonymous-statistics)). Not shown in a
  public demo.
- **Support the project**: Guestroll has no paid plan and no ads; these
  buttons lead to its Ko-fi, PayPal and GitHub Sponsors pages. The same links
  sit in the footer of every admin page. Once an event is over with at least
  20 photos and every photo is moderated, a small card may suggest it at the
  end of the page: **Later** hides it for
  14 days, **Don't show again** for good. The instance's host can remove all
  of it with `SUPPORT_LINKS=off` (see
  [Configuration](configuration.md#support-links-in-the-admin)).

Event emails (summaries, photos waiting for approval) go to the instance
address in **Email** and to every account managing the event that set an
address. Instance alerts (failed sign-ins, disk) go to the owners.
