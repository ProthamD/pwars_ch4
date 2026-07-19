/**
 * @fileoverview NextAuth v5 configuration.
 * Supports both Google OAuth and email/password Credentials.
 * Users are stored in MongoDB Atlas (stadiumiq database).
 */

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/lib/models/User";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),

    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        persona: { label: "Persona", type: "text" },
      },
      /**
       * Validates credentials against hashed password in MongoDB.
       * Returns user object on success, null on failure.
       */
      async authorize(credentials) {
        const email = (credentials?.email as string)?.toLowerCase().trim();
        const password = credentials?.password as string;

        if (!email || !password) {
          console.error("[Auth] Missing email or password");
          return null;
        }

        // Basic email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          console.error("[Auth] Invalid email format:", email);
          return null;
        }

        try {
          await connectToDatabase();

          // Explicitly select password (hidden by default via select:false)
          const user = await UserModel.findOne({ email }).select("+password");
          if (!user) {
            console.error("[Auth] No user found for email:", email);
            return null;
          }
          if (!user.password) {
            console.error("[Auth] User exists but has no password (Google OAuth account?):", email);
            return null;
          }

          const isValid = await bcrypt.compare(password, user.password);
          if (!isValid) {
            console.error("[Auth] Password mismatch for:", email);
            return null;
          }

          // Update last login time and persona
          const updateData: any = { lastLoginAt: new Date() };
          if (credentials?.persona) {
            updateData.persona = credentials.persona;
          }
          await UserModel.updateOne({ email }, updateData);

          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            image: user.image,
          };
        } catch (error) {
          console.error("[Auth] DB error during credentials authorize:", error);
          return null;
        }
      },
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
     * On Google sign-in: upsert user in MongoDB with google provider.
     * Credentials users are created via /api/auth/signup endpoint.
     */
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          await connectToDatabase();
          const existingUser = await UserModel.findOne({ email: user.email });
          const { cookies } = await import("next/headers");
          const cookieStore = await cookies();
          const pendingPersona = cookieStore.get("pendingPersona")?.value as "fan" | "organizer" | "volunteer" | "staff" | undefined;

          if (!existingUser) {
            await UserModel.create({
              email: user.email ?? "",
              name: user.name ?? "Unknown",
              image: user.image ?? undefined,
              provider: "google",
              persona: pendingPersona ?? "fan",
            });
          } else {
            const { cookies } = await import("next/headers");
            const cookieStore = await cookies();
            const pendingPersona = cookieStore.get("pendingPersona")?.value as "fan" | "organizer" | "volunteer" | "staff" | undefined;
            
            await UserModel.updateOne(
              { email: user.email },
              { 
                lastLoginAt: new Date(),
                ...(pendingPersona ? { persona: pendingPersona } : {})
              }
            );
          }
        } catch (error) {
          console.error("Google signIn DB error:", error);
        }
      }
      return true;
    },

    /**
     * Enrich JWT token with persona from DB.
     */
    async jwt({ token, user }) {
      if (user) {
        try {
          await connectToDatabase();
          const dbUser = await UserModel.findOne({ email: token.email });
          token.persona = dbUser?.persona ?? "fan";
          token.userId = dbUser?._id?.toString();
        } catch {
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
        (session.user as { persona?: string; userId?: string }).persona =
          token.persona as string;
        (session.user as { persona?: string; userId?: string }).userId =
          token.userId as string;
      }
      return session;
    },
  },
});
