import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createCache } from "../src/services/cache.service.js";

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const tenMinuteCache = (options) => createCache({ ttlFor: () => 10 * MINUTE, ...options });

describe("createCache", () => {
  it("returns the stored value without loading again, and logs miss then hit", async () => {
    const cache = tenMinuteCache();
    const load = vi.fn().mockResolvedValue("rain");

    expect(await cache.get("hamburg", load)).toBe("rain");
    expect(await cache.get("hamburg", load)).toBe("rain");

    expect(load).toHaveBeenCalledTimes(1);
    expect(console.log.mock.calls).toEqual([["cache miss: hamburg"], ["cache hit: hamburg"]]);
  });

  it("loads again once the value's lifetime is over", async () => {
    const cache = tenMinuteCache();
    const load = vi.fn().mockResolvedValue("rain");

    await cache.get("hamburg", load);
    vi.advanceTimersByTime(10 * MINUTE - 1);
    await cache.get("hamburg", load);
    expect(load).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await cache.get("hamburg", load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one load between simultaneous requests", async () => {
    const cache = tenMinuteCache();
    const load = vi.fn().mockResolvedValue("rain");

    const values = await Promise.all([cache.get("hamburg", load), cache.get("hamburg", load)]);

    expect(values).toEqual(["rain", "rain"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not keep a failed load", async () => {
    const cache = tenMinuteCache();
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue("rain");

    await expect(cache.get("hamburg", load)).rejects.toThrow("down");
    expect(await cache.get("hamburg", load)).toBe("rain");
  });

  it("removes the oldest entry when full", async () => {
    const cache = tenMinuteCache({ maxEntries: 2 });
    const load = vi.fn().mockResolvedValue("rain");

    await cache.get("hamburg", load);
    await cache.get("berlin", load);
    await cache.get("paris", load); // pushes hamburg out
    await cache.get("berlin", load);
    expect(load).toHaveBeenCalledTimes(3);

    await cache.get("hamburg", load);
    expect(load).toHaveBeenCalledTimes(4);
  });
});
