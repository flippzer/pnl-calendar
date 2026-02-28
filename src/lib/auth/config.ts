import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { seedDefaultTerminals } from "@/lib/services/terminal.service";
import { addWallet } from "@/lib/services/wallet.service";
import { AppError } from "@/lib/utils/errors";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Solana Wallet",
      credentials: {
        walletAddress: { label: "Wallet Address", type: "text" },
      },
      async authorize(credentials) {
        const walletAddress = credentials?.walletAddress as string;
        if (!walletAddress) return null;

        let user = await db.query.users.findFirst({
          where: eq(users.primaryWalletAddress, walletAddress),
        });

        if (!user) {
          const [newUser] = await db
            .insert(users)
            .values({ primaryWalletAddress: walletAddress })
            .returning();
          user = newUser;

          await seedDefaultTerminals(user.id);
          await addWallet(user.id, { address: walletAddress, label: "Primary" });
        }

        return {
          id: user.id,
          name: user.displayName,
          email: walletAddress,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.userId) session.user.id = token.userId as string;
      return session;
    },
  },
  pages: { signIn: "/login" },
});

export async function getAuthenticatedUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }
  return session.user.id;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      { success: false, error: { code: error.code, message: error.message } },
      { status: error.statusCode }
    );
  }
  console.error("Unhandled API error:", error);
  return NextResponse.json(
    {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    },
    { status: 500 }
  );
}
