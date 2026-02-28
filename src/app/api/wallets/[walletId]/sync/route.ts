import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { syncWallet } from "@/lib/services/trade-ingestion.service";
import { syncWalletSchema } from "@/lib/validators/wallet.schema";

type Params = { params: Promise<{ walletId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { walletId } = await params;
    const body = await request.json().catch(() => ({}));
    const data = syncWalletSchema.parse(body);
    const result = await syncWallet(userId, walletId, data.fullResync);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
