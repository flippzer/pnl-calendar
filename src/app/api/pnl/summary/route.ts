import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { getPnlSummary } from "@/lib/services/pnl.service";
import { summaryQuerySchema } from "@/lib/validators/pnl.schema";

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = summaryQuerySchema.parse(searchParams);
    const data = await getPnlSummary(userId, query.startDate, query.endDate, {
      walletId: query.walletId,
      terminalSlug: query.terminalSlug,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
