import fs from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext } from "@playwright/test";
import yauzl from "yauzl";
import { admin, client, createEvent, photo } from "../helpers";

const fixture = (name: string) => fs.readFileSync(path.join(__dirname, "../../fixtures", name));

/** A photo with its caption, as the guest page sends it (a form field next to the file). */
async function upload(api: APIRequestContext, slug: string, caption?: string, key?: string) {
  return api.post(`/api/e/${slug}/photos`, {
    headers: key ? { "Idempotency-Key": key } : {},
    multipart: { photo: { name: "p.jpg", mimeType: "image/jpeg", buffer: await photo() }, ...(caption === undefined ? {} : { caption }) },
  });
}

const edit = (api: APIRequestContext, slug: string, id: string, data: unknown) => api.patch(`/api/e/${slug}/photos/${id}`, { data: data as Record<string, unknown> });
const hostEdit = (host: APIRequestContext, eventId: string, id: string, data: unknown) => host.patch(`/api/admin/events/${eventId}/photos/${id}`, { data: data as Record<string, unknown> });

async function guestOf(baseURL: string, slug: string) {
  const guest = await client(baseURL);
  await guest.post(`/api/e/${slug}/join`);
  return guest;
}

async function albumOf(host: APIRequestContext, eventId: string, query = "") {
  return (await (await host.get(`/api/admin/events/${eventId}/photos${query}`)).json()) as { photos: { id: string; caption?: string; captionStatus?: string; status: string }[]; counts: Record<string, number> };
}

test.describe("guest captions", () => {
  test("travel with the upload, plain and normalized, and show in the shared album", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);

    const res = await upload(alice, event.slug, "  Uncle\nTom's   <b>speech</b> 🥂\u202e ");
    expect(res.status()).toBe(201);
    const { photo: dto } = await res.json();
    expect(dto).toMatchObject({ caption: "Uncle Tom's <b>speech</b> 🥂", captionStatus: "visible", captionEditable: true });

    // Another guest reads the visible caption, never its state nor a way to change it.
    const bob = await guestOf(baseURL!, event.slug);
    const shared = (await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0];
    expect(shared.caption).toBe("Uncle Tom's <b>speech</b> 🥂");
    expect(shared.captionStatus).toBeUndefined();
    expect(shared.captionEditable).toBeUndefined();
    // The guest page renders it as text.
    const page = await (await bob.get(`/e/${event.slug}`)).text();
    expect(page).not.toContain("<b>speech</b>");
  });

  test("an empty caption is none, and one past 140 code points is refused before anything is stored", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const guest = await guestOf(baseURL!, event.slug);

    const blank = await upload(guest, event.slug, "   ");
    expect(blank.status()).toBe(201);
    expect((await blank.json()).photo.caption).toBeUndefined();
    // 140 emoji: 280 UTF-16 units, 560 bytes, still 140 characters.
    expect((await upload(guest, event.slug, "🎉".repeat(140))).status()).toBe(201);
    const long = await upload(guest, event.slug, "a".repeat(141));
    expect(long.status()).toBe(400);
    expect((await long.json()).details).toEqual({ caption: "too_long" });
    expect((await albumOf(host, event.id)).photos).toHaveLength(2);
  });

  test("what draws nothing is no caption; stacked accents are capped, emoji kept whole", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const guest = await guestOf(baseURL!, event.slug);
    const cp = (...points: number[]) => String.fromCodePoint(...points);
    const stored = async (text: string) => {
      const res = await upload(guest, event.slug, text);
      expect(res.status(), [...text].map((c) => c.codePointAt(0)!.toString(16)).join(" ")).toBe(201);
      return (await res.json()).photo.caption as string | undefined;
    };
    for (const nothing of [cp(0x200b, 0x200b), cp(0x2060), cp(0x3164), cp(0x2800), cp(0x202e, 0x2066), cp(0x180e), cp(0xe0041, 0xe0042)]) {
      expect(await stored(nothing)).toBeUndefined();
    }
    expect(await stored(`hi${cp(0xe0041, 0xe0042)}`)).toBe("hi");
    expect(await stored(`a${cp(0xfff9)}b`)).toBe("ab");
    // A mark split from its letter by a removed character still composes (normalized last).
    expect(await stored(`e${cp(0x200e, 0x301)}`)).toBe(cp(0xe9));
    const zalgo = (await stored(`a${cp(0x301).repeat(139)}`))!;
    expect(zalgo.normalize("NFD")).toBe(`a${cp(0x301).repeat(3)}`);
    const family = cp(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467, 0x200d, 0x1f466);
    expect(await stored(family)).toBe(family);
  });

  test("a video carries its caption in a header", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { allowVideos: true });
    const guest = await guestOf(baseURL!, event.slug);
    const poster = await photo();
    const send = (caption: string) =>
      guest.post(`/api/e/${event.slug}/photos`, {
        headers: { "Content-Type": "application/vnd.guestroll.video", "X-Poster-Bytes": String(poster.length), "X-Caption": caption },
        data: Buffer.concat([poster, fixture("clip.mov")]),
      });
    const res = await send(encodeURIComponent("Première danse 💃"));
    expect(res.status()).toBe(201);
    expect((await res.json()).photo.caption).toBe("Première danse 💃");
    for (const bad of ["%E0%A4%A", "caf\u00e9", "%C0%AF", "%ED%A0%80"]) {
      const broken = await send(bad);
      expect(broken.status(), bad).toBe(400);
      expect((await broken.json()).details).toEqual({ caption: "invalid" });
    }
  });

  test("the author adds, edits and removes it later; nobody else can", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug)).json();
    expect(dto.caption).toBeUndefined();
    expect(dto.captionEditable).toBe(true);

    const added = await edit(alice, event.slug, dto.id, { caption: "First dance" });
    expect(added.status()).toBe(200);
    expect((await added.json()).photo).toMatchObject({ caption: "First dance", captionStatus: "visible" });
    expect((await (await edit(alice, event.slug, dto.id, { caption: "First dance 💃" })).json()).photo.caption).toBe("First dance 💃");

    // Another guest, a stranger, a gallery visitor: one answer, whatever the photo.
    const bob = await guestOf(baseURL!, event.slug);
    const stranger = await client(baseURL!);
    for (const api of [bob, stranger]) {
      const res = await edit(api, event.slug, dto.id, { caption: "Mine now" });
      expect(res.status()).toBe(404);
    }
    expect((await edit(bob, event.slug, "no-such-photo", { caption: "x" })).status()).toBe(404);
    // An admin's session alone isn't the guest.
    expect((await edit(host, event.slug, dto.id, { caption: "From the admin session" })).status()).toBe(404);
    // Another origin can't write it for her.
    const forged = await alice.patch(`/api/e/${event.slug}/photos/${dto.id}`, { data: { caption: "x" }, headers: { Origin: "https://evil.example" } });
    expect(forged.status()).toBe(403);

    for (const body of [{}, { caption: 42 }, { caption: ["a"] }, { caption: { toString: "x" } }, { caption: "a".repeat(141) }]) {
      expect((await edit(alice, event.slug, dto.id, body)).status(), JSON.stringify(body).slice(0, 40)).toBe(400);
    }
    const broken = await alice.patch(`/api/e/${event.slug}/photos/${dto.id}`, { headers: { "Content-Type": "application/json" }, data: '{"caption":' });
    expect(broken.status()).toBe(400);
    const polluted = await alice.patch(`/api/e/${event.slug}/photos/${dto.id}`, { headers: { "Content-Type": "application/json" }, data: '{"__proto__":{"caption":"x"}}' });
    expect(polluted.status()).toBe(400);

    expect((await albumOf(host, event.id)).photos[0].caption).toBe("First dance 💃");
    const removed = await edit(alice, event.slug, dto.id, { caption: null });
    expect((await removed.json()).photo.caption).toBeUndefined();
    expect((await albumOf(host, event.id)).photos[0].caption).toBeUndefined();
  });

  test("an admin previewing the guest page can caption the photo that browser just sent", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    // The guest page lets a signed-in admin in without the join that records the
    // event on the guest cookie. The upload still belongs to this browser.
    const uploaded = await upload(host, event.slug);
    expect(uploaded.status()).toBe(201);
    const { photo: dto } = await uploaded.json();
    expect(dto).toMatchObject({ mine: true, captionEditable: true });

    const saved = await edit(host, event.slug, dto.id, { caption: "Smile" });
    expect(saved.status()).toBe(200);
    expect((await saved.json()).photo).toMatchObject({ caption: "Smile", captionEditable: true });

    // Another admin, with no guest cookie of their own, still isn't this guest.
    const other = await admin(baseURL!);
    expect((await edit(other, event.slug, dto.id, { caption: "Not theirs" })).status()).toBe(404);
  });

  test("with captions off, an upload keeps its photo and drops the words, and edits are refused", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { guestCaptions: false, sharedAlbum: "during" });
    const guest = await guestOf(baseURL!, event.slug);
    const res = await upload(guest, event.slug, "Hello");
    expect(res.status()).toBe(201);
    const { photo: dto } = await res.json();
    expect(dto.caption).toBeUndefined();
    expect(dto.captionEditable).toBe(false);
    const refused = await edit(guest, event.slug, dto.id, { caption: "Hello" });
    expect(refused.status()).toBe(403);
    expect((await refused.json()).error).toBe("captions_off");

    // Turned off after the fact: the captions stay the hosts', guests read none.
    await host.patch(`/api/admin/events/${event.id}`, { data: { guestCaptions: true } });
    const later = (await (await upload(guest, event.slug, "Still here")).json()).photo;
    expect(later.caption).toBe("Still here");
    await host.patch(`/api/admin/events/${event.id}`, { data: { guestCaptions: false } });
    const listed = (await (await guest.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos;
    expect(listed.map((p: { caption?: string }) => p.caption)).toEqual([undefined, undefined]);
    expect((await albumOf(host, event.id)).photos.find((p) => p.id === later.id)?.caption).toBe("Still here");
    expect((await host.patch(`/api/admin/events/${event.id}`, { data: { guestCaptions: "yes" } })).status()).toBe(400);
  });

  test("follow the moderation: in pre-moderation they wait, approving the photo approves them", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { moderation: "pre", sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "Waiting")).json();
    expect(dto).toMatchObject({ status: "pending", caption: "Waiting", captionStatus: "pending" });

    expect((await albumOf(host, event.id)).counts.captions).toBe(1);
    // The approval names the words the hosts were shown.
    const approval = await host.post(`/api/admin/events/${event.id}/photos`, { data: { action: "approve", ids: [dto.id], captions: { [dto.id]: "Waiting" } } });
    expect(await approval.json()).toEqual({ changed: 1, captionsApproved: [dto.id] });
    const approved = await albumOf(host, event.id);
    expect(approved.photos[0]).toMatchObject({ status: "visible", captionStatus: "visible" });
    expect(approved.counts.captions).toBe(0);

    // A later change waits again, the photo stays in the album, and other guests see the photo without it.
    await edit(alice, event.slug, dto.id, { caption: "Changed" });
    const bob = await guestOf(baseURL!, event.slug);
    const seen = (await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0];
    expect(seen.id).toBe(dto.id);
    expect(seen.caption).toBeUndefined();
    const toApprove = await albumOf(host, event.id, "?captions=pending");
    expect(toApprove.photos.map((p) => p.id)).toEqual([dto.id]);
    expect(toApprove.counts).toMatchObject({ all: 1, visible: 1, pending: 0, captions: 1 });

    expect((await hostEdit(host, event.id, dto.id, { captionStatus: "visible" })).status()).toBe(400);
    expect((await hostEdit(host, event.id, dto.id, { captionStatus: "visible", seen: "Changed" })).status()).toBe(200);
    expect((await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0].caption).toBe("Changed");

    // A hidden photo's waiting caption doesn't wait for anyone.
    await edit(alice, event.slug, dto.id, { caption: "Changed again" });
    expect((await albumOf(host, event.id)).counts.captions).toBe(1);
    await host.post(`/api/admin/events/${event.id}/photos`, { data: { action: "hide", ids: [dto.id] } });
    const hidden = await albumOf(host, event.id, "?captions=pending");
    expect(hidden.photos).toHaveLength(0);
    expect(hidden.counts.captions).toBe(0);
  });

  test("words changed after the hosts looked are never approved with that look", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { moderation: "pre", sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "Lovely evening")).json();
    // The hosts load the queue…
    const shown = (await albumOf(host, event.id)).photos[0];
    expect(shown.caption).toBe("Lovely evening");
    // …the guest changes the words before the click lands…
    await edit(alice, event.slug, dto.id, { caption: "Something rude" });
    const approval = await host.post(`/api/admin/events/${event.id}/photos`, { data: { action: "approve", ids: [dto.id], captions: { [dto.id]: shown.caption } } });
    // The answer says which captions went along: none here, so the page keeps it waiting.
    expect(await approval.json()).toEqual({ changed: 1, captionsApproved: [] });
    // …the photo is approved, the new words still wait.
    const after = await albumOf(host, event.id);
    expect(after.photos[0]).toMatchObject({ status: "visible", caption: "Something rude", captionStatus: "pending" });
    expect(after.counts.captions).toBe(1);
    const bob = await guestOf(baseURL!, event.slug);
    expect((await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0].caption).toBeUndefined();

    // Approving the caption alone with the old words: refused, nothing shown.
    const stale = await hostEdit(host, event.id, dto.id, { captionStatus: "visible", seen: "Lovely evening" });
    expect(stale.status()).toBe(409);
    expect((await stale.json()).error).toBe("caption_changed");
    expect((await albumOf(host, event.id)).photos[0].captionStatus).toBe("pending");
  });

  test("the photo booth can't caption its photos, through the upload or afterwards", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const { boothKey } = await (await host.post(`/api/admin/events/${event.id}/booth`)).json();
    const booth = await client(baseURL!);
    expect((await booth.post(`/api/e/${event.slug}/booth`, { data: { key: boothKey } })).status()).toBe(200);
    const res = await upload(booth, event.slug, "From the kiosk");
    expect(res.status()).toBe(201);
    const { photo: dto } = await res.json();
    expect(dto.caption).toBeUndefined();
    expect(dto.captionEditable).toBe(false);
    const refused = await edit(booth, event.slug, dto.id, { caption: "Written at the kiosk" });
    expect(refused.status()).toBe(403);
    expect((await albumOf(host, event.id)).photos[0].caption).toBeUndefined();
    expect((await (await booth.get(`/api/e/${event.slug}/photos`)).json()).photos[0].captionEditable).toBe(false);
    // Turned off, or its key replaced: the kiosk stays a shared device.
    expect((await host.delete(`/api/admin/events/${event.id}/booth`)).ok()).toBe(true);
    const after = await edit(booth, event.slug, dto.id, { caption: "Kiosk after the booth is off" });
    expect(after.status()).toBe(403);
    const later = await (await upload(booth, event.slug, "Still the kiosk")).json();
    expect(later.photo.caption).toBeUndefined();
    expect((await albumOf(host, event.id)).photos.every((p) => p.caption === undefined)).toBe(true);
  });

  test("words the hosts wrote are theirs: the guest can't change or remove them", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const bob = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "Rude words")).json();
    expect(await (await hostEdit(host, event.id, dto.id, { caption: "Happy wedding!" })).json()).toEqual({ caption: "Happy wedding!", captionStatus: "visible" });
    for (const caption of ["Rude words back", null]) {
      const res = await edit(alice, event.slug, dto.id, { caption });
      expect(res.status()).toBe(403);
      expect((await res.json()).error).toBe("caption_locked");
    }
    expect((await (await alice.get(`/api/e/${event.slug}/photos`)).json()).photos[0]).toMatchObject({ caption: "Happy wedding!", captionEditable: false });
    expect((await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0].caption).toBe("Happy wedding!");
    // Hidden then shown again, still theirs.
    await hostEdit(host, event.id, dto.id, { captionStatus: "hidden" });
    await hostEdit(host, event.id, dto.id, { captionStatus: "visible", seen: "Happy wedding!" });
    expect((await edit(alice, event.slug, dto.id, { caption: "x" })).status()).toBe(403);
  });

  test("once uploads close or the event ends, a guest's change waits for the hosts, even without moderation", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const bob = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "During the party")).json();
    expect(dto.captionStatus).toBe("visible");

    await host.patch(`/api/admin/events/${event.id}`, { data: { uploadsOpen: false } });
    const late = await edit(alice, event.slug, dto.id, { caption: "Weeks later" });
    expect(late.status()).toBe(200);
    expect((await late.json()).photo).toMatchObject({ caption: "Weeks later", captionStatus: "pending" });
    expect((await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0].caption).toBeUndefined();
    expect((await albumOf(host, event.id, "?captions=pending")).photos.map((p) => p.id)).toEqual([dto.id]);
    // Saving the same words again doesn't change that.
    expect((await (await edit(alice, event.slug, dto.id, { caption: "Weeks later" })).json()).photo.captionStatus).toBe("pending");

    // Same once the hosts end the event.
    const ended = await createEvent(host, { sharedAlbum: "during" });
    const carol = await guestOf(baseURL!, ended.slug);
    const { photo: shot } = await (await upload(carol, ended.slug, "Before the end")).json();
    expect((await host.post(`/api/admin/events/${ended.id}/end`)).ok()).toBe(true);
    const after = await edit(carol, ended.slug, shot.id, { caption: "After the end" });
    expect(after.status()).toBe(200);
    expect((await after.json()).photo.captionStatus).toBe("pending");
    const dave = await guestOf(baseURL!, ended.slug);
    expect((await (await dave.get(`/api/e/${ended.slug}/photos?scope=all`)).json()).photos.find((p: { id: string }) => p.id === shot.id)?.caption).toBeUndefined();
  });

  test("a hidden caption goes back to visible or to waiting (the review's Undo)", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "Visible text")).json();
    expect(await (await hostEdit(host, event.id, dto.id, { captionStatus: "hidden" })).json()).toEqual({ caption: "Visible text", captionStatus: "hidden" });
    expect(await (await hostEdit(host, event.id, dto.id, { captionStatus: "visible", seen: "Visible text" })).json()).toEqual({ caption: "Visible text", captionStatus: "visible" });
    await hostEdit(host, event.id, dto.id, { captionStatus: "hidden" });
    expect(await (await hostEdit(host, event.id, dto.id, { captionStatus: "pending" })).json()).toEqual({ caption: "Visible text", captionStatus: "pending" });
    // Back to waiting, the guest's own words again: theirs to change.
    const mine = (await (await alice.get(`/api/e/${event.slug}/photos`)).json()).photos[0];
    expect(mine).toMatchObject({ caption: "Visible text", captionStatus: "pending", captionEditable: true });
  });

  test("hosts hide, edit and remove a caption without touching the photo; a removed one stays removed", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { sharedAlbum: "during" });
    const alice = await guestOf(baseURL!, event.slug);
    const bob = await guestOf(baseURL!, event.slug);
    const { photo: dto } = await (await upload(alice, event.slug, "Rude words")).json();
    const bobSees = async () => (await (await bob.get(`/api/e/${event.slug}/photos?scope=all`)).json()).photos[0];

    const hidden = await hostEdit(host, event.id, dto.id, { captionStatus: "hidden" });
    expect(await hidden.json()).toEqual({ caption: "Rude words", captionStatus: "hidden" });
    expect((await bobSees()).caption).toBeUndefined();
    const mine = (await (await alice.get(`/api/e/${event.slug}/photos`)).json()).photos[0];
    expect(mine.caption).toBeUndefined();
    expect(mine.captionEditable).toBe(false);
    const locked = await edit(alice, event.slug, dto.id, { caption: "Sorry" });
    expect(locked.status()).toBe(403);
    expect((await locked.json()).error).toBe("caption_locked");

    expect(await (await hostEdit(host, event.id, dto.id, { caption: "  Kind words " })).json()).toEqual({ caption: "Kind words", captionStatus: "visible" });
    expect((await bobSees()).caption).toBe("Kind words");
    expect(await (await hostEdit(host, event.id, dto.id, { caption: null })).json()).toEqual({ caption: null, captionStatus: "hidden" });
    expect((await bobSees()).caption).toBeUndefined();
    expect((await edit(alice, event.slug, dto.id, { caption: "Again" })).status()).toBe(403);
    // Nothing left to show; the hosts' list still says it is removed.
    expect((await hostEdit(host, event.id, dto.id, { captionStatus: "visible", seen: "Kind words" })).status()).toBe(404);
    expect((await hostEdit(host, event.id, dto.id, { captionStatus: "pending" })).status()).toBe(404);
    const removed = (await albumOf(host, event.id)).photos[0];
    expect(removed.caption).toBeUndefined();
    expect(removed.captionStatus).toBe("hidden");

    const photoNow = (await albumOf(host, event.id)).photos[0];
    expect(photoNow.status).toBe("visible");
    for (const body of [{}, { captionStatus: "approved" }, { caption: 1 }, { caption: "a".repeat(141) }]) {
      expect((await hostEdit(host, event.id, dto.id, body)).status()).toBe(400);
    }
    expect((await hostEdit(host, event.id, "no-such-photo", { caption: "x" })).status()).toBe(404);
    // A guest can't use the admin route, nor another event's admin path.
    expect((await hostEdit(alice, event.id, dto.id, { caption: null })).status()).toBe(401);
    const other = await createEvent(host);
    expect((await hostEdit(host, other.id, dto.id, { caption: null })).status()).toBe(404);
  });

  test("a resend with the same key stores one photo and keeps its first caption", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const guest = await guestOf(baseURL!, event.slug);
    const key = crypto.randomUUID();
    const file = await photo();
    const send = (caption?: string) =>
      guest.post(`/api/e/${event.slug}/photos`, {
        headers: { "Idempotency-Key": key },
        multipart: { photo: { name: "p.jpg", mimeType: "image/jpeg", buffer: file }, ...(caption === undefined ? {} : { caption }) },
      });

    const first = await send("First words");
    expect(first.status()).toBe(201);
    // The phone lost the answer and sends again: same photo, same caption, whatever this one carries.
    for (const caption of ["Other words", undefined, ""]) {
      const again = await send(caption);
      expect(again.status()).toBe(200);
      expect(again.headers()["idempotent-replayed"]).toBe("true");
      expect((await again.json()).photo.caption).toBe("First words");
    }
    expect((await albumOf(host, event.id)).photos).toHaveLength(1);

    // A first attempt stored without words: the resend with the caption written since doesn't add it…
    const bare = crypto.randomUUID();
    const sendBare = (caption?: string) =>
      guest.post(`/api/e/${event.slug}/photos`, { headers: { "Idempotency-Key": bare }, multipart: { photo: { name: "p.jpg", mimeType: "image/jpeg", buffer: file }, ...(caption === undefined ? {} : { caption }) } });
    const { photo: stored } = await (await sendBare()).json();
    const replay = await sendBare("Written meanwhile");
    expect((await replay.json()).photo.caption).toBeUndefined();
    // …the page sends it as an edit, as the queue does.
    expect((await (await edit(guest, event.slug, stored.id, { caption: "Written meanwhile" })).json()).photo.caption).toBe("Written meanwhile");
    expect((await albumOf(host, event.id)).photos).toHaveLength(2);
  });

  test("the photo counts and quotas don't change with captions", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host, { maxPhotosPerGuest: 2 });
    const guest = await guestOf(baseURL!, event.slug);
    const { photo: a } = await (await upload(guest, event.slug, "One")).json();
    await upload(guest, event.slug);
    const before = (await albumOf(host, event.id)).counts;
    await edit(guest, event.slug, a.id, { caption: "One, edited" });
    await edit(guest, event.slug, a.id, { caption: null });
    expect((await albumOf(host, event.id)).counts).toEqual(before);
    // The quota counts photos: editing captions never uses it up, and it's still full.
    expect((await upload(guest, event.slug, "Three")).status()).toBe(403);
  });

  test("the hosts' ZIP holds captions.csv; a gallery link's only while captions are on", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const guest = await guestOf(baseURL!, event.slug);
    await upload(guest, event.slug, "=1+1 and a 🥂");
    await upload(guest, event.slug);

    const zip = await (await host.get(`/api/admin/events/${event.id}/archive`)).body();
    const entries = await unzip(zip);
    expect(entries.map((e) => e.name)).toHaveLength(3);
    const csv = entries.find((e) => e.name === "captions.csv")!.body.toString("utf8");
    expect(csv).toMatch(/^\ufeff"file","name","caption"\r\n"0001-guest-[0-9a-f]{8}\.jpg","","'=1\+1 and a 🥂"\r\n$/);
    expect(entries.map((e) => e.name)).toContain(csv.split("\r\n")[1].split(",")[0].replace(/"/g, ""));

    const { share, password } = await (await host.post(`/api/admin/events/${event.id}/shares`, { data: {} })).json();
    const visitor = await client(baseURL!);
    const token = share.token as string;
    await visitor.post(`/api/g/${token}/unlock`, { data: { password } });
    const linkZip = async () => (await unzip(await (await visitor.get(`/api/g/${token}/archive`)).body())).map((e) => e.name);
    expect(await linkZip()).toContain("captions.csv");
    await host.patch(`/api/admin/events/${event.id}`, { data: { guestCaptions: false } });
    expect(await linkZip()).not.toContain("captions.csv");
    expect((await (await visitor.get(`/api/g/${token}/photos`)).json()).photos.map((p: { caption?: string }) => p.caption)).toEqual([undefined, undefined]);
  });

  test("in a ZIP with a folder per place, captions.csv names each photo by its path", async ({ baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    const { spots } = await (await host.post(`/api/admin/events/${event.id}/spots`, { data: { labels: ["Table 1", "Bar & Co"] } })).json();
    const guest = await guestOf(baseURL!, event.slug);
    for (const [caption, at] of [['=HYPERLINK("http://x")', spots[0].id], ["@SUM(1)", spots[1].id], ["-2+3", undefined], ['plain "quoted"', spots[0].id]] as const) {
      const res = await guest.post(`/api/e/${event.slug}/photos${at ? `?at=${at}` : ""}`, { multipart: { photo: { name: "p.jpg", mimeType: "image/jpeg", buffer: await photo() }, caption } });
      expect(res.status()).toBe(201);
    }
    for (const query of ["", "?places=1"]) {
      const entries = await unzip(await (await host.get(`/api/admin/events/${event.id}/archive${query}`)).body());
      const names = entries.map((e) => e.name);
      const csv = entries.find((e) => e.name === "captions.csv")!.body.toString("utf8");
      const rows = csv.replace(/^\ufeff/, "").trimEnd().split("\r\n").slice(1);
      expect(rows).toHaveLength(4);
      const paths = rows.map((row) => row.slice(1, row.indexOf('",')));
      for (const p of paths) expect(names).toContain(p);
      if (query) expect(paths.every((p) => p.includes("/"))).toBe(true);
      else expect(paths.some((p) => p.includes("/"))).toBe(false);
      // Formulas stay text, quotes doubled.
      expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
      expect(csv).toContain(`"'@SUM(1)"`);
      expect(csv).toContain(`"'-2+3"`);
      expect(csv).toContain(`"plain ""quoted"""`);
    }
  });
});

function unzip(zip: Buffer): Promise<{ name: string; body: Buffer }[]> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(zip, { lazyEntries: true }, (error, file) => {
      if (error || !file) return reject(error);
      const out: { name: string; body: Buffer }[] = [];
      file.on("error", reject);
      file.on("end", () => resolve(out));
      file.on("entry", (entry: yauzl.Entry) => {
        file.openReadStream(entry, (err, stream) => {
          if (err || !stream) return reject(err);
          const chunks: Buffer[] = [];
          stream.on("data", (chunk: Buffer) => chunks.push(chunk));
          stream.on("end", () => {
            out.push({ name: entry.fileName, body: Buffer.concat(chunks) });
            file.readEntry();
          });
        });
      });
      file.readEntry();
    });
  });
}
