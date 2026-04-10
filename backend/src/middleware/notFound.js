import { fail } from "../utils/response.js";

export function notFound(req, res) {
  res.status(404).json(fail("Not found", 404));
}

