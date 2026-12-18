"use client";

/* eslint-disable @next/next/no-img-element -- photos come from an auth-checked route */
import { Heart } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { mediaUrl } from "@/components/guest/PhotoGrid";
import { useLocale, useT } from "@/components/I18nProvider";
import { cn } from "@/components/ui";
import type { AdminEvent } from "@/lib/events";
import { formatNumber } from "@/lib/format";
import type { MessageDto } from "@/lib/messages";
import type { PhotoDto } from "@/lib/photos";
import type { GamesSettings } from "@/lib/games/rules";
import type { WallStyle } from "@/lib/wall";
import { momentAt, type MomentRange } from "@/lib/moments";
import { BingoBanner, gamePanels, gamesOn, useWallGames, WallGamePanel, type GamePanel } from "./WallGames";

const POLL_MS = 5_000;
const STYLE_POLL_MS = 20_000;
// In the single layout, one slide in this many is a guestbook message when there are some.
const MESSAGE_EVERY = 4;
// With games on, one slide in this many is a game panel; one in two while a vote is open.
const GAME_EVERY = 4;

type Slide = { kind: "photo"; photo: PhotoDto } | { kind: "message"; message: MessageDto };

interface LiveWallProps {
  eventId: string;
  eventName: string;
  joinUrl: string;
  initialStyle: WallStyle;
  challenges: AdminEvent["challenges"];
  /** The event takes captions (`guestCaptions`): off, the wall shows none, as guests see none. */
  initialCaptions: boolean;
  /** The event's places, for the caption when the wall shows them. */
  places?: { id: string; label: string }[];
  /** The custom guest page's picture behind the wall, when the hosts carry their page over to it (drawn by the server). */
  backdrop?: ReactNode;
  /** The programme, for the moment going on now when the wall shows it. */
  moments?: MomentRange[];
  /** The event's games: with one on, its panels take turns with the photos. */
  initialGames: GamesSettings;
}

/** Polls the admin APIs: the wall runs in a signed-in browser, so it sees exactly what the hosts approved. */
function useWallData(eventId: string, style: WallStyle) {
  const [photos, setPhotos] = useState<PhotoDto[]>([]);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const seen = useRef(new Set<string>());
  const fresh = useRef<PhotoDto[]>([]);

  useEffect(() => {
    let alive = true;
    seen.current = new Set();
    fresh.current = [];
    async function poll() {
      const query = style.favoritesOnly ? "status=visible&favorites=1" : "status=visible";
      const res = await fetch(`/api/admin/events/${eventId}/photos?${query}`).catch(() => null);
      if (alive && res?.ok) {
        const data = (await res.json()) as { photos: PhotoDto[] };
        const unseen = data.photos.filter((p) => !seen.current.has(p.id));
        // The first poll fills the rotation; only later arrivals count as "new".
        if (seen.current.size > 0) fresh.current.push(...unseen.reverse());
        unseen.forEach((p) => seen.current.add(p.id));
        setPhotos(data.photos.slice(0, 60));
      }
      if (!style.showMessages) return setMessages([]);
      const m = await fetch(`/api/admin/events/${eventId}/messages?status=visible`).catch(() => null);
      if (alive && m?.ok) setMessages(((await m.json()) as { messages: MessageDto[] }).messages.filter((x) => x.text).slice(0, 30));
    }
    void poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [eventId, style.favoritesOnly, style.showMessages]);

  return { photos, messages, fresh };
}

/** The hosts may change the wall from another tab: it picks the new settings up without a reload. */
function useLiveStyle(eventId: string, initial: WallStyle, initialCaptions: boolean, initialMoments: MomentRange[], initialGames: GamesSettings) {
  const [style, setStyle] = useState(initial);
  const [captions, setCaptions] = useState(initialCaptions);
  const [moments, setMoments] = useState(initialMoments);
  const [games, setGames] = useState(initialGames);
  useEffect(() => {
    const timer = setInterval(async () => {
      const res = await fetch(`/api/admin/events/${eventId}`).catch(() => null);
      if (res?.ok) {
        const event = ((await res.json()) as { event: AdminEvent }).event;
        const next = event.wallStyle;
        setStyle((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
        setCaptions(event.guestCaptions);
        setMoments((current) => (JSON.stringify(current) === JSON.stringify(event.momentRanges) ? current : event.momentRanges));
        setGames((current) => (JSON.stringify(current) === JSON.stringify(event.games) ? current : event.games));
      }
    }, STYLE_POLL_MS);
    return () => clearInterval(timer);
  }, [eventId]);
  return { style, captions, moments, games };
}

/** Projector mode: new photos jump the queue so the room sees them within seconds. */
export function LiveWall({ eventId, eventName, joinUrl, initialStyle, challenges, initialCaptions, places = [], backdrop, moments: initialMoments = [], initialGames }: LiveWallProps) {
  const t = useT();
  const { style, captions, moments, games: gameSettings } = useLiveStyle(eventId, initialStyle, initialCaptions, initialMoments, initialGames);
  const { photos, messages, fresh } = useWallData(eventId, style);
  const games = useWallGames(eventId, gamesOn(gameSettings));
  const [panel, setPanel] = useState<GamePanel | null>(null);
  const [tick, setTick] = useState(0);
  const [current, setCurrent] = useState<Slide | null>(null);
  const index = useRef(0);
  const labels = useMemo(() => new Map(challenges.map((c) => [c.id, c.label])), [challenges]);

  const placeLabels = useMemo(() => new Map(places.map((p) => [p.id, p.label])), [places]);
  // The place goes after the rest, when the hosts show it: "Camille · Table 4".
  const caption = (photo: PhotoDto) => {
    const base = captionText(photo);
    const place = style.showPlaces && photo.spotId ? placeLabels.get(photo.spotId) : undefined;
    return place ? (base ? t("admin.wall.withPlace", { caption: base, place }) : place) : base;
  };
  const captionText = (photo: PhotoDto) => {
    const challenge = style.showChallenges && photo.challengeId ? labels.get(photo.challengeId) : undefined;
    const name = style.showNames && photo.guestName ? photo.guestName : undefined;
    if (challenge && name) return t("admin.wall.challengeBy", { challenge, name });
    if (challenge) return challenge;
    return name ? t("admin.wall.by", { name }) : "";
  };

  const [lead, setLead] = useState<PhotoDto | null>(null);
  const panels = useMemo(() => gamePanels(games.state), [games.state]);
  const latest = useRef({ photos, messages, layout: style.layout, panels });
  useEffect(() => {
    latest.current = { photos, messages, layout: style.layout, panels };
  }, [photos, messages, style.layout, panels]);

  // On every tick: a new arrival leads (the single slide, or the big mosaic
  // tile); otherwise the single layout moves to the next slide. Runs in the
  // timer, reading the latest data through a ref, so it never restarts the clock.
  useEffect(() => {
    let n = 0;
    let gameTurn = -1;
    const advance = () => {
      n += 1;
      setTick(n);
      const { photos, messages, layout, panels } = latest.current;
      // Games take a slide now and then, in every layout; the photos pick up where they were.
      const every = panels.includes("vote") ? 2 : GAME_EVERY;
      if (panels.length > 0 && n % every === every - 1) {
        gameTurn += 1;
        return setPanel(panels[gameTurn % panels.length]);
      }
      setPanel(null);
      const upcoming = fresh.current.shift() ?? null;
      if (layout !== "single") return setLead(upcoming);
      if (upcoming) return setCurrent({ kind: "photo", photo: upcoming });
      if (messages.length && n % MESSAGE_EVERY === MESSAGE_EVERY - 1) {
        return setCurrent({ kind: "message", message: messages[Math.floor(n / MESSAGE_EVERY) % messages.length] });
      }
      if (!photos.length) return setCurrent(null);
      index.current = (index.current + 1) % photos.length;
      setCurrent({ kind: "photo", photo: photos[index.current] });
    };
    // The first slide shows as soon as data arrives, then one per `slideSeconds`.
    const first = setTimeout(advance, 600);
    const timer = setInterval(advance, style.slideSeconds * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [style.slideSeconds, fresh]);

  // Mosaic and grid: the rotation moves one step per tick, behind the new arrival if there is one.
  const offset = photos.length ? tick % photos.length : 0;
  const ordered = useMemo(() => {
    const rotated = [...photos.slice(offset), ...photos.slice(0, offset)];
    return lead ? [lead, ...rotated.filter((p) => p.id !== lead.id)] : rotated;
  }, [photos, offset, lead]);

  // The latest count from the last poll (a slide may hold an older copy of the photo); null hides the heart.
  const counts = useMemo(() => new Map(photos.map((p) => [p.id, p.reactions ?? 0])), [photos]);
  const hearts = (photo: PhotoDto): number | null => {
    if (!style.showHearts) return null;
    const n = counts.get(photo.id) ?? photo.reactions ?? 0;
    return n > 0 ? n : null;
  };

  // The guest's words, approved ones only (the wall reads the admin API, which has them all).
  // The latest from the last poll: the hosts may have removed it since the slide was picked.
  const words = useMemo(() => new Map(photos.map((p) => [p.id, p.captionStatus === "visible" ? p.caption : undefined])), [photos]);
  const quote = (photo: PhotoDto): string | undefined => {
    if (!style.showCaptions || !captions) return undefined;
    return words.has(photo.id) ? words.get(photo.id) : photo.captionStatus === "visible" ? photo.caption : undefined;
  };

  const message = messages.length ? messages[Math.floor(tick / 2) % messages.length] : null;
  const empty = photos.length === 0 && !(current?.kind === "message");
  // The clock, read every half minute: the wall moves from "Cocktail" to "Dinner" on its own.
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    if (!style.showMoment) return;
    const read = () => setClock(Date.now());
    const first = setTimeout(read, 0);
    const timer = setInterval(read, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [style.showMoment]);
  const now = style.showMoment && clock !== null ? momentAt(moments, clock) : null;

  return (
    <div className="relative isolate flex h-dvh w-full flex-col overflow-hidden bg-black text-white">
      {backdrop}
      <header className="flex shrink-0 items-baseline justify-between gap-6 px-10 pt-7 pb-4">
        <p className="gp-title min-w-0 truncate text-4xl font-extrabold tracking-tight [font-stretch:80%]">
          {eventName}
          {now && <span className="ml-4 font-semibold text-white/70">· {now.label}</span>}
        </p>
        {style.showUrl && !style.showQr && <p className="shrink-0 text-xl text-white/60">{joinUrl.replace(/^https?:\/\//, "")}</p>}
      </header>

      <main className="relative min-h-0 flex-1 px-10 pb-10">
        {panel && games.state && panels.includes(panel) ? (
          <WallGamePanel panel={panel} state={games.state} />
        ) : empty ? (
          <p className="grid h-full place-items-center text-4xl font-semibold text-white/60">{t("admin.wall.waiting")}</p>
        ) : style.layout === "single" ? (
          <SingleSlide slide={current ?? (photos[0] ? { kind: "photo", photo: photos[0] } : null)} caption={caption} hearts={hearts} quote={quote} />
        ) : (
          <TileWall layout={style.layout} photos={ordered} caption={caption} hearts={hearts} quote={quote} />
        )}
      </main>

      {style.layout !== "single" && style.showMessages && message && (
        <footer key={message.id} className={cn("mx-10 mb-8 flex shrink-0 animate-[wall-in_700ms_ease-out] items-baseline gap-4 rounded-xl bg-white/10 px-6 py-4 text-2xl", style.showQr && "mr-[calc(16vh+18rem)]")}>
          <span className="line-clamp-2 flex-1 text-pretty">“{message.text}”</span>
          {message.guestName && <span className="shrink-0 text-white/60">{message.guestName}</span>}
        </footer>
      )}

      {games.banner && <BingoBanner key={games.banner.id} notice={games.banner} />}

      {style.showQr && (
        <aside className="absolute right-8 bottom-8 flex items-center gap-4 rounded-2xl bg-white p-4 text-[#1a1b1d] shadow-2xl">
          <img src={`/api/admin/events/${eventId}/qr?format=svg`} alt="" className="size-[16vh] min-h-24" />
          <p className="max-w-48 text-[clamp(1rem,2.2vh,1.6rem)] leading-tight font-bold text-balance">{t("admin.wall.scan")}</p>
        </aside>
      )}
    </div>
  );
}

type Hearts = (p: PhotoDto) => number | null;
type Quote = (p: PhotoDto) => string | undefined;

/** The guests' hearts on a print: a small count, never who. */
function HeartCount({ n, className }: { n: number; className?: string }) {
  const t = useT();
  const shown = formatNumber(n, useLocale());
  return (
    <span className={cn("flex items-center gap-[0.3em] font-semibold tabular-nums", className)}>
      <Heart className="size-[1em] fill-current" aria-hidden />
      {shown}
      <span className="sr-only">{t("admin.wall.hearts", { n: shown })}</span>
    </span>
  );
}

function SingleSlide({ slide, caption, hearts, quote }: { slide: Slide | null; caption: (p: PhotoDto) => string; hearts: Hearts; quote: Quote }) {
  if (!slide) return null;
  if (slide.kind === "message") {
    return (
      <figure key={slide.message.id} className="grid h-full animate-[wall-in_700ms_ease-out] place-items-center">
        <blockquote className="max-w-[70vw] space-y-6 text-center">
          <p className="text-[clamp(2rem,5vh,4.5rem)] leading-tight font-bold text-balance">“{slide.message.text}”</p>
          {slide.message.guestName && <footer className="text-[clamp(1.25rem,3vh,2.25rem)] text-white/60">{slide.message.guestName}</footer>}
        </blockquote>
      </figure>
    );
  }
  const photo = slide.photo;
  const n = hearts(photo);
  const words = quote(photo);
  return (
    <div className="relative grid h-full place-items-center">
      <img key={`bg-${photo.id}`} src={mediaUrl(photo.id, "display")} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-25 blur-3xl" />
      {/* A print: white border, wider at the bottom where the photographer is credited. */}
      <figure key={photo.id} className="relative flex max-h-full animate-[wall-in_700ms_ease-out] flex-col bg-white p-[1.2vh] pb-0 shadow-2xl">
        {photo.video ? (
          // Muted: a projector's speakers would talk over the party.
          <video src={mediaUrl(photo.id, "play")} poster={mediaUrl(photo.id, "display")} autoPlay muted loop playsInline className={cn("max-w-[80vw] object-contain", words ? "max-h-[calc(100dvh-14rem-10vh)]" : "max-h-[calc(100dvh-14rem)]")} />
        ) : (
          <img src={mediaUrl(photo.id, "display")} alt="" className={cn("max-w-[80vw] object-contain", words ? "max-h-[calc(100dvh-14rem-10vh)]" : "max-h-[calc(100dvh-14rem)]")} />
        )}
        {/*
          The guest's words on the print's border, above the credit: two lines at most, read
          from the back of the room. As wide as the photo, never wider (w-0 min-w-full), and in
          italics rather than quotes, which the two-line cut would leave open.
        */}
        {words && (
          <p dir="auto" className="line-clamp-2 w-0 min-w-full px-[4vh] pt-[1.5vh] text-center text-[clamp(1.25rem,3.2vh,2.5rem)] leading-tight font-semibold text-balance text-[#1a1b1d] italic [overflow-wrap:anywhere]">
            {words}
          </p>
        )}
        <figcaption className="relative flex h-[7vh] min-h-12 items-center justify-center px-4 text-[clamp(1rem,2.4vh,1.75rem)] font-semibold text-[#1a1b1d]">
          {caption(photo)}
          {n !== null && <HeartCount n={n} className="absolute right-[1.2vh] text-[#d6264f]" />}
        </figcaption>
      </figure>
    </div>
  );
}

const TILE_COUNT = { mosaic: 5, grid: 15 } as const;

function TileWall({ layout, photos, caption, hearts, quote }: { layout: "mosaic" | "grid"; photos: PhotoDto[]; caption: (p: PhotoDto) => string; hearts: Hearts; quote: Quote }) {
  const tiles = photos.slice(0, TILE_COUNT[layout]);
  return (
    <ul role="list" className={cn("grid h-full gap-3", layout === "mosaic" ? "grid-cols-4 grid-rows-2" : "grid-cols-5 grid-rows-3")}>
      {tiles.map((photo, i) => {
        const text = caption(photo);
        const n = hearts(photo);
        const words = quote(photo);
        return (
          <li key={photo.id} className={cn("relative min-h-0 animate-[wall-in_700ms_ease-out] overflow-hidden rounded-lg bg-white/5", layout === "mosaic" && i === 0 && "col-span-2 row-span-2")}>
            {/* The whole photo, never cropped: the thumbnail is a square crop, so the display
                copy is shown fitted, over a blurred copy of itself that fills the tile. */}
            <img src={mediaUrl(photo.id, "thumb")} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-xl" />
            <img src={mediaUrl(photo.id, "display")} alt="" className="relative size-full object-contain" />
            {(text || words) && (
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-8 pb-2 text-[clamp(0.9rem,1.8vh,1.4rem)] font-semibold">
                {words && (
                  <span dir="auto" className="line-clamp-2 leading-snug italic [overflow-wrap:anywhere]">
                    {words}
                  </span>
                )}
                {text && <span className={cn("block truncate", words && "font-normal text-white/75")}>{text}</span>}
              </span>
            )}
            {n !== null && <HeartCount n={n} className="absolute top-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-[clamp(0.9rem,1.8vh,1.4rem)]" />}
          </li>
        );
      })}
    </ul>
  );
}
