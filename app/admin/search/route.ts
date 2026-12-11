import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin/auth";
import { searchAll } from "@/lib/admin/queries";

export async function GET(request: Request) {
  const admin = await getAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q") ?? "";
  const results = await searchAll(q);
  return NextResponse.json(results);
}
