import NotFoundError from "../utils/NotFoundError.js";

export function notFound(req, res) {
  throw new NotFoundError("Route not found" );
}