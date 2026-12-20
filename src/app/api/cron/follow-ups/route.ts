import { sendFollowUps } from "@/lib/requests";

async function handle(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await sendFollowUps());
}

export const GET = handle;
export const POST = handle;
