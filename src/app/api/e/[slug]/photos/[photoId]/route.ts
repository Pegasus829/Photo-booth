import { NextResponse } from "next/server";
import { getGuestSession } from "@/lib/auth/session";
import { getViewer } from "@/lib/auth/viewer";
import { boothDevice } from "@/lib/booth";
import { parseCaption } from "@/lib/caption";
import { getEventBySlug } from "@/lib/events";
import { apiError, rateLimited, readJson } from "@/lib/http";
import { deleteGuestPhoto, getPhoto, setGuestCaption, toPhotoDto } from "@/lib/photos";
import { canEnterEvent, captionWrite, guestCaptionStatus } from "@/lib/policy";
import { limiters } from "@/lib/security/limiters";
import { clientIp, isSameOrigin } from "@/lib/security/request";

type Context = RouteContext<"/api/e/[slug]/photos/[photoId]">;

/**
 * A guest takes back one of their photos, at any time, even after the event:
 * the photo is theirs to remove (right to erasure). Files go with the row.
 */
export async function DELETE(request: Request, { params }: Context) {
  if (!isSameOrigin(request)) return apiError("forbidden");
  const { slug, photoId } = await params;
  const event = getEventBySlug(slug);
  const session = await getGuestSession();
  // Same answer for "not yours" and "doesn't exist": ids must not be probeable.
  if (!event || !session.guestId) return apiError("not_found");
  return (await deleteGuestPhoto(photoId, event.id, session.guestId)) ? NextResponse.json({ ok: true }) : apiError("not_found");
}

/**
 * `{ caption }`: the guest writes, changes or (`null` or blank) removes the
 * caption of one of their own photos. It waits for the hosts when photos do,
 * and always once uploads are closed or the event has ended: the album lives on
 * after the party, and a late change shows once the hosts approve it.
 */
export async function PATCH(request: Request, { params }: Context) {
  if (!isSameOrigin(request)) return apiError("forbidden");
  const { slug, photoId } = await params;
  const event = getEventBySlug(slug);
  if (!event) return apiError("not_found");
  // The write is the guest's: an admin edits other people's captions from the admin,
  // where the words aren't theirs. Entry is checked on the session that opened the
  // page, though. The guest page lets an admin in without joining, and the photo
  // that browser just sent is marked theirs (`captionEditable`). Requiring the
  // event in the guest cookie after dropping the admin would answer "not found"
  // for a caption the page itself offered.
  const entered = await getViewer();
  const viewer = { ...entered, admin: undefined, booth: boothDevice(event, await getGuestSession()) };
  if (!viewer.guestId || !canEnterEvent(event, entered)) return apiError("not_found");
  const photo = getPhoto(photoId);
  const write = photo ? captionWrite(event, photo, viewer) : "not_found";
  if (write !== "ok") return apiError(write);

  const json = await readJson(request);
  if (!json.ok) return json.response;
  const body = json.body;
  if (typeof body !== "object" || body === null || !Object.hasOwn(body, "caption")) return apiError("bad_request", { caption: "required" });
  const caption = parseCaption((body as { caption: unknown }).caption);
  if (!caption.ok) return apiError("bad_request", { caption: caption.error });

  const ip = clientIp(request);
  for (const check of [
    limiters.caption.consume(viewer.guestId),
    limiters.captionPerEvent.consume(event.id),
    ip === "direct" ? null : limiters.captionPerIp.consume(ip),
  ]) {
    if (check && !check.allowed) return rateLimited(check.retryAfterMs);
  }

  const updated = setGuestCaption(photo!, caption.caption, guestCaptionStatus(event));
  // The hosts hid the photo or its caption between the check and the write.
  if (!updated) {
    const now = getPhoto(photoId);
    return apiError(now && captionWrite(event, now, viewer) === "caption_locked" ? "caption_locked" : "not_found");
  }
  return NextResponse.json({ photo: toPhotoDto(updated, viewer, undefined, event) }, { headers: { "Cache-Control": "private, no-store" } });
}
