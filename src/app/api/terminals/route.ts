import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId, handleApiError } from "@/lib/auth/config";
import {
  getTerminalConfigs,
  addTerminalConfig,
} from "@/lib/services/terminal.service";
import { addTerminalSchema } from "@/lib/validators/terminal.schema";

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    const terminals = await getTerminalConfigs(userId);
    return NextResponse.json({ success: true, data: terminals });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    const body = await request.json();
    const data = addTerminalSchema.parse(body);
    const terminal = await addTerminalConfig(userId, data);
    return NextResponse.json({ success: true, data: terminal }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
