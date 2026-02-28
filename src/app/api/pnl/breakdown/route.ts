import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { getFeeBreakdown } from "@/lib/services/pnl.service";
import { breakdownQuerySchema } from "@/lib/validators/pnl.schema";

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = breakdownQuerySchema.parse(searchParams);
    const data = await getFeeBreakdown(
      userId,
      query.startDate,
      query.endDate,
      query.walletId
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
