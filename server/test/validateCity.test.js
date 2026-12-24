import { describe, it, expect, vi } from "vitest";
import { validateCity } from "../src/middleware/validateCity.js";

function validate(city) {
  const res = { locals: {} };
  const next = vi.fn();
  validateCity({ query: { city } }, res, next);
  return { res, next };
}

describe("validateCity", () => {
  it.each(["...", "-", "'", ". , -"])("rejects %j because it has no letters", (city) => {
    expect(() => validate(city)).toThrow(
      expect.objectContaining({
        status: 400,
        message: "City name must contain at least one letter",
      }),
    );
  });

  it.each(["Hamburg", "St. John's", "Köln", "東京"])("accepts %s", (city) => {
    const { res, next } = validate(city);

    expect(res.locals.city).toBe(city);
    expect(next).toHaveBeenCalledOnce();
  });
});
