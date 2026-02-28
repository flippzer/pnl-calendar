import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import {
  getWalletById,
  updateWallet,
  deleteWallet,
} from "@/lib/services/wallet.service";
import { updateWalletSchema } from "@/lib/validators/wallet.schema";

type Params = { params: Promise<{ walletId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { walletId } = await params;
    const wallet = await getWalletById(userId, walletId);
    return NextResponse.json({ success: true, data: wallet });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { walletId } = await params;
    const body = await request.json();
    const data = updateWalletSchema.parse(body);
    const wallet = await updateWallet(userId, walletId, data);
    return NextResponse.json({ success: true, data: wallet });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { walletId } = await params;
    await deleteWallet(userId, walletId);
    return NextResponse.json({ success: true, data: null });
  } catch (error) {
    return handleApiError(error);
  }
}
