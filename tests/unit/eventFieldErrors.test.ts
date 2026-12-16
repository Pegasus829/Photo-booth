import { describe, expect, it } from "vitest";
import { checkEventForm, EVENT_FIELD_ERRORS, eventFieldErrorKey } from "@/lib/eventFieldErrors";
import { messages } from "@/lib/i18n/messages";
import { createTranslator } from "@/lib/i18n/translate";
import { parseEventInput } from "@/lib/validation";

const translate = (locale: keyof typeof messages, key: Parameters<ReturnType<typeof createTranslator>>[0]) => createTranslator(messages[locale])(key);

// Every field wrong at once: the validation reports each one it knows.
const ALL_INVALID = {
  name: "x",
  description: "d".repeat(501),
  eventDate: "tomorrow",
  accentColor: "red",
  accessCode: "123",
  uploadsCloseAt: "soon",
  uploadsOpen: "yes",
  askGuestName: 1,
  collectGuestEmails: 1,
  notifyAdminSummary: 1,
  emailGuestsGallery: 1,
  galleryLinkDownload: 1,
  galleryMailIncludesPassword: 1,
  galleryLinkFavorites: 1,
  guestbookEnabled: 1,
  guestbookVoice: 1,
  guestbookInGallery: 1,
  guestReactions: "yes",
  captureFilters: 1,
  liveCamera: 1,
  allowVideos: 1,
  moderation: "maybe",
  sharedAlbum: "always",
  captureMode: "film",
  frame: "neon",
  maxPhotosPerGuest: -1,
  galleryLinkDays: 99999,
  defaultLocale: "xx",
  challenges: "not a list",
  wallStyle: "big",
  qrStyle: 3,
};

const base = { name: "Party", description: "", accessCode: "", removeCode: false, maxPhotosPerGuest: 0, galleryLinkDays: 30, challenges: [] };

describe("event field errors", () => {
  it("map every field the validation can refuse to a message of its own", () => {
    const result = parseEventInput(ALL_INVALID, true);
    expect(result.ok).toBe(false);
    const fields = Object.keys((result as { errors: Record<string, string> }).errors);
    expect(fields.length).toBeGreaterThan(25);
    for (const field of fields) expect(Object.keys(EVENT_FIELD_ERRORS), field).toContain(field);
    expect(Object.keys(parseEventInput(null, true).ok ? {} : (parseEventInput(null, true) as { errors: object }).errors)).toEqual(["body"]);
  });

  it("are translated in every language, and something sensible for an unknown field", () => {
    for (const locale of ["en", "fr", "it", "es", "de"] as const) {
      for (const key of new Set(Object.values(EVENT_FIELD_ERRORS))) {
        const text = translate(locale, key);
        expect(text, `${locale} ${key}`).not.toBe(key);
      }
    }
    expect(eventFieldErrorKey("somethingNew")).toBe("admin.fieldErrors.invalid");
    expect(translate("fr", eventFieldErrorKey("name"))).toBe("Entre 2 et 80 caractères.");
  });

  it("are caught before sending by the server's own rules", () => {
    expect(checkEventForm(base)).toEqual([]);
    expect(checkEventForm({ ...base, name: " x " })).toEqual(["name"]);
    expect(checkEventForm({ ...base, name: "n".repeat(81) })).toEqual(["name"]);
    expect(checkEventForm({ ...base, accessCode: "12345" })).toEqual(["accessCode"]);
    // Removing the code ignores what's typed.
    expect(checkEventForm({ ...base, accessCode: "12345", removeCode: true })).toEqual([]);
    expect(checkEventForm({ ...base, maxPhotosPerGuest: 1.5, galleryLinkDays: 4000 })).toEqual(["maxPhotosPerGuest", "galleryLinkDays"]);
    expect(checkEventForm({ ...base, challenges: Array.from({ length: 31 }, (_, i) => ({ label: `c${i}` })) })).toEqual(["challenges"]);
    // Empty rows are dropped before sending, as the server does.
    expect(checkEventForm({ ...base, challenges: [{ label: " " }, { label: "Dance" }] })).toEqual([]);
    // Control characters don't count: the server strips them before measuring.
    const pasted = `${"d".repeat(60)}\u0007\n`;
    expect(checkEventForm({ ...base, challenges: [{ label: pasted }] })).toEqual([]);
    expect(parseEventInput({ name: "ok", challenges: [{ label: pasted }] }, true).ok).toBe(true);
    expect(checkEventForm({ ...base, challenges: [{ label: "d".repeat(61) }] })).toEqual(["challenges"]);

    // The same inputs the server accepts or refuses.
    for (const [input, field] of [
      [{ name: "x" }, "name"],
      [{ name: "ok", accessCode: "12345" }, "accessCode"],
      [{ name: "ok", maxPhotosPerGuest: 1.5 }, "maxPhotosPerGuest"],
    ] as const) {
      const server = parseEventInput(input, true);
      expect(server.ok ? [] : Object.keys(server.errors)).toEqual([field]);
    }
  });
});
