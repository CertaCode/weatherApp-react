import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import fixture from "./fixtures/forecast.json";
import { getForecast } from "../src/services/weather.service.js";

vi.mock("../src/config/env.js", () => ({
  env: { WEATHER_API_URL: "http://provider.test", WEATHER_API_KEY: "test-key" },
}));

const MINUTE = 60_000;

// The provider answers with the city's clock set to `localtime`.
function providerAt(localtime) {
  const data = structuredClone(fixture);
  data.location.localtime = localtime;
  return vi.spyOn(axios, "get").mockResolvedValue({ data });
}

// The cache lives as long as the module, so every test uses its own city.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-23T12:00:00Z"));
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("getForecast caching", () => {
  it("calls the provider once for the same city, ignoring capitals and extra spaces", async () => {
    const get = providerAt("2026-11-23 14:05");

    const first = await getForecast("New York");
    const second = await getForecast("  new   YORK ");

    expect(second).toEqual(first);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("calls the provider again after 10 minutes", async () => {
    const get = providerAt("2026-11-23 14:05");

    await getForecast("Berlin");
    vi.advanceTimersByTime(10 * MINUTE - 1);
    await getForecast("Berlin");
    expect(get).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await getForecast("Berlin");
    expect(get).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["Paris", "2026-11-23 14:55"],
    ["Oslo", "2026-11-23 9:55"], // the provider does not always pad the hour
  ])("drops %s when the city's hour changes", async (city, localtime) => {
    vi.setSystemTime(new Date("2026-11-23T12:55:40Z"));
    const get = providerAt(localtime);

    await getForecast(city);
    vi.advanceTimersByTime(4 * MINUTE + 19_000); // xx:59:59
    await getForecast(city);
    expect(get).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000); // the next hour
    await getForecast(city);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
