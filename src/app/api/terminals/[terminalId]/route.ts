import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import {
  getTerminalConfigById,
  updateTerminalConfig,
  deleteTerminalConfig,
} from "@/lib/services/terminal.service";
import { updateTerminalSchema } from "@/lib/validators/terminal.schema";

type Params = { params: Promise<{ terminalId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { terminalId } = await params;
    const terminal = await getTerminalConfigById(userId, terminalId);
    return NextResponse.json({ success: true, data: terminal });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { terminalId } = await params;
    const body = await request.json();
    const data = updateTerminalSchema.parse(body);
    const terminal = await updateTerminalConfig(userId, terminalId, data);
    return NextResponse.json({ success: true, data: terminal });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const userId = await getAuthenticatedUserId();
    const { terminalId } = await params;
    await deleteTerminalConfig(userId, terminalId);
    return NextResponse.json({ success: true, data: null });
  } catch (error) {
    return handleApiError(error);
  }
}
