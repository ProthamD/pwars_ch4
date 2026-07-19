/**
 * @fileoverview NextAuth v5 configuration with Google OAuth provider.
 * Stores user sessions in MongoDB and enriches with persona selection.
 */

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/lib/models/User";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    /**
     * Persist user to MongoDB on first sign-in.
     */
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          await connectToDatabase();
          const existingUser = await UserModel.findOne({ email: user.email });
          if (!existingUser) {
            await UserModel.create({
              email: user.email ?? "",
              name: user.name ?? "Unknown",
              image: user.image ?? undefined,
              provider: "google",
              persona: "fan", // default persona
              createdAt: new Date(),
            });
          }
        } catch (error) {
          console.error("Error saving user to MongoDB:", error);
        }
      }
      return true;
    },

    /**
     * Enrich JWT with user persona from DB.
     */
    async jwt({ token, user }) {
      if (user) {
        try {
          await connectToDatabase();
          const dbUser = await UserModel.findOne({ email: token.email });
          token.persona = dbUser?.persona ?? "fan";
          token.userId = dbUser?._id?.toString();
        } catch (error) {
          console.error("Error fetching user persona:", error);
          token.persona = "fan";
        }
      }
      return token;
    },

    /**
     * Expose persona and userId in the session object.
     */
    async session({ session, token }) {
      if (session.user) {
        (session.user as { persona?: string; userId?: string }).persona = token.persona as string;
        (session.user as { persona?: string; userId?: string }).userId = token.userId as string;
      }
      return session;
    },
  },
});
