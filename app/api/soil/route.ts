import { handleSoilRequest } from "@/lib/soil-survey/api";

// The soil lookup reads two public services per request, so it is never prerendered.
// Caching happens in lib/soil-survey (in-memory, one day) and through Cache-Control.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return handleSoilRequest(req);
}
