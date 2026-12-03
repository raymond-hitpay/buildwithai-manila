import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(v: string): string {
  // Quote every cell; neutralise spreadsheet formulas (=, +, -, @).
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** GET /api/admin/attendees → CSV of everyone who signed in with Google. */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Supabase isn't configured." }, { status: 500 });
  }

  const rows: string[][] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    for (const u of data.users) {
      if (u.is_anonymous || !u.email) continue;
      const meta = u.user_metadata ?? {};
      rows.push([
        String(meta.full_name ?? meta.name ?? ""),
        u.email,
        u.created_at ?? "",
        u.last_sign_in_at ?? "",
      ]);
    }
    if (data.users.length < 1000) break;
  }

  const csv = [["name", "email", "first_sign_in", "last_sign_in"], ...rows]
    .map((r) => r.map(csvCell).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buildwithai-attendees.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
