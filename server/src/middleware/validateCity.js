import BadRequestError from "../utils/BadRequestError.js";

export function validateCity(req, res, next) {
  const city = String(req.query.city ?? "").trim();

  if (!city) throw new BadRequestError("Query parameter 'city' is required");
  if (city.length > 60) throw new BadRequestError("City name is too long");
  if (!/^[\p{L}\p{M}\s.,'-]+$/u.test(city)) {
    throw new BadRequestError("City name contains invalid characters");
  }
  if (!/\p{L}/u.test(city)) {
    throw new BadRequestError("City name must contain at least one letter");
  }

  res.locals.city = city; // pass the cleaned value to the next handler
  next(); // continue to the controller
}