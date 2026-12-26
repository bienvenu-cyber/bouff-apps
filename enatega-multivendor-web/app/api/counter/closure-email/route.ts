import { NextResponse } from "next/server";
import { sendClosureEmail } from "@/lib/server/closure-email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return NextResponse.json({ sent: false }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ sent: false }, { status: 400 }); }
  const id = body && typeof body === "object" && "closureId" in body ? body.closureId : null;
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ sent: false }, { status: 400 });
  }
  try {
    const result = await sendClosureEmail(token, id);
    // The SDK logs delivery failures; do not disclose private report content in the response.
    return NextResponse.json({ sent: result.sent }, { status: result.sent ? 200 : 503 });
  } catch {
    return NextResponse.json({ sent: false }, { status: 403 });
  }
}