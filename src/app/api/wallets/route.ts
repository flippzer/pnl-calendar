import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import { getWallets, addWallet } from "@/lib/services/wallet.service";
import { addWalletSchema } from "@/lib/validators/wallet.schema";

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    const wallets = await getWallets(userId);
    return NextResponse.json({ success: true, data: wallets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const body = await request.json();
    const data = addWalletSchema.parse(body);
    const wallet = await addWallet(userId, data);
    return NextResponse.json({ success: true, data: wallet }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
