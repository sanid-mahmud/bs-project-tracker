import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/db";

// A short piece of the hash, so that a password change or reset ends older sessions.
export const passwordVersion = (hash: string) => hash.slice(-16);

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(input) {
        const email = String(input?.email ?? "").trim().toLowerCase();
        const user = await db.user.findUnique({ where: { email } });
        if (!user || user.archivedAt) return null;
        if (!(await bcrypt.compare(String(input?.password ?? ""), user.passwordHash))) return null;
        return { id: user.id, pv: passwordVersion(user.passwordHash) };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) Object.assign(token, { uid: user.id, pv: (user as { pv?: string }).pv });
      return token;
    },
    session({ session, token }) {
      return Object.assign(session, { uid: token.uid as string, pv: token.pv as string });
    },
  },
});
