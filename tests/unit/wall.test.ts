import { describe, expect, it } from "vitest";
import { DEFAULT_WALL, parseWallStyle, readWallStyle } from "@/lib/wall";

describe("wall style", () => {
  it("falls back to the defaults for anything unknown", () => {
    expect(parseWallStyle(null)).toEqual(DEFAULT_WALL);
    expect(parseWallStyle({ layout: "carousel", showQr: "yes" })).toEqual(DEFAULT_WALL);
    expect(readWallStyle("{broken")).toEqual(DEFAULT_WALL);
  });

  it("keeps the hearts off the wall unless asked", () => {
    expect(DEFAULT_WALL.showHearts).toBe(false);
    expect(parseWallStyle({ showHearts: true }).showHearts).toBe(true);
    expect(parseWallStyle({ showHearts: "yes" }).showHearts).toBe(false);
  });

  it("keeps the guest link on the wall unless asked to hide it", () => {
    expect(DEFAULT_WALL.showUrl).toBe(true);
    expect(parseWallStyle({}).showUrl).toBe(true);
    expect(parseWallStyle({ showUrl: false }).showUrl).toBe(false);
    expect(parseWallStyle({ showUrl: "yes" }).showUrl).toBe(true);
  });

  it("keeps the places off the wall unless asked", () => {
    expect(DEFAULT_WALL.showPlaces).toBe(false);
    expect(parseWallStyle({ showPlaces: true }).showPlaces).toBe(true);
    expect(parseWallStyle({ showPlaces: 1 }).showPlaces).toBe(false);
    // The moment going on: off until the hosts turn it on.
    expect(DEFAULT_WALL.showMoment).toBe(false);
    expect(parseWallStyle({ showMoment: true }).showMoment).toBe(true);
    expect(parseWallStyle({ showMoment: "yes" }).showMoment).toBe(false);
  });

  it("keeps valid choices and clamps the pace", () => {
    expect(parseWallStyle({ layout: "mosaic", showQr: true, slideSeconds: 1 })).toMatchObject({ layout: "mosaic", showQr: true, slideSeconds: 3 });
    expect(parseWallStyle({ slideSeconds: 999 }).slideSeconds).toBe(30);
    expect(parseWallStyle({ slideSeconds: 7.6 }).slideSeconds).toBe(8);
  });
});
