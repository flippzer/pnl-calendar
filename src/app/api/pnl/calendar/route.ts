import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { getCalendarData } from "@/lib/services/pnl.service";
import { calendarQuerySchema } from "@/lib/validators/pnl.schema";

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = calendarQuerySchema.parse(searchParams);
    const data = await getCalendarData(userId, query.month, {
      walletId: query.walletId,
      terminalSlug: query.terminalSlug,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
