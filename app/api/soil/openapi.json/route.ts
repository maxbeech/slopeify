import { soilOpenApi } from "@/lib/soil-survey/openapi";

export const dynamic = "force-static";
export const revalidate = 604800;

export function GET() {
  return Response.json(soilOpenApi(), { headers: { "Access-Control-Allow-Origin": "*" } });
}
