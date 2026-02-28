import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { getTokenPrice } from "@/lib/services/price.service";
import { ValidationError } from "@/lib/utils/errors";

export async function GET(request: NextRequest) {
  try {
    await getAuthenticatedUserId();
    const mint = request.nextUrl.searchParams.get("mint");
    if (!mint) {
      throw new ValidationError("Query parameter 'mint' is required");
    }
    const data = await getTokenPrice(mint);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
