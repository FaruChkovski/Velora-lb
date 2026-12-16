import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db";
import { getAdminAuth } from "@/lib/firebase-admin";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function providerFromFirebase(signInProvider: string | undefined): string {
  switch (signInProvider) {
    case "google.com":
      return "google";
    case "password":
      return "credentials";
    case "phone":
      return "phone";
    default:
      return "firebase";
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: { error: "/auth-error" },
  events: {
    async createUser({ user }) {
      // Bootstrap: promote env-listed emails to ADMIN on OAuth creation.
      // The signIn callback can run before a brand-new OAuth user is
      // persisted, so promotion must also happen here.
      const email = user.email?.toLowerCase();
      if (email && user.id && adminEmails().includes(email)) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: { role: "ADMIN" },
          });
        } catch {
          /* signIn callback retries the promotion */
        }
      }
    },
  },
  providers: [
    Credentials({
      id: "firebase",
      name: "Firebase",
      credentials: {
        idToken: { label: "Firebase ID token", type: "text" },
      },
      async authorize(credentials) {
        const idToken = String(credentials?.idToken ?? "");
        if (!idToken) return null;

        let decoded;
        try {
          decoded = await getAdminAuth().verifyIdToken(idToken, true);
        } catch {
          return null;
        }

        const uid = decoded.uid;
        const email = decoded.email?.trim().toLowerCase() ?? null;
        const emailVerified = Boolean(decoded.email_verified);
        const name = typeof decoded.name === "string" ? decoded.name : null;
        const image = typeof decoded.picture === "string" ? decoded.picture : null;
        const provider = providerFromFirebase(
          decoded.firebase?.sign_in_provider,
        );

        try {
          const user = await prisma.$transaction(async (tx) => {
            const existingAccount = await tx.account.findUnique({
              where: {
                provider_providerAccountId: {
                  provider,
                  providerAccountId: uid,
                },
              },
              include: { user: true },
            });

            let dbUser = existingAccount?.user ?? null;

            if (!dbUser && email && emailVerified) {
              // Same-email linking is only allowed for verified emails (Google
              // guarantees this), mirroring the previous Auth.js Google policy.
              dbUser = await tx.user.findUnique({ where: { email } });
            }

            const isAdmin = Boolean(email && adminEmails().includes(email));

            if (!dbUser) {
              dbUser = await tx.user.create({
                data: {
                  name,
                  email,
                  emailVerified:
                    email && emailVerified ? new Date() : null,
                  image,
                  role: isAdmin ? "ADMIN" : "CUSTOMER",
                },
              });
            } else {
              dbUser = await tx.user.update({
                where: { id: dbUser.id },
                data: {
                  name: name ?? dbUser.name,
                  image: image ?? dbUser.image,
                  emailVerified:
                    dbUser.emailVerified ??
                    (email && emailVerified ? new Date() : null),
                  ...(isAdmin && dbUser.role !== "ADMIN"
                    ? { role: "ADMIN" as const }
                    : {}),
                },
              });
            }

            if (!existingAccount) {
              await tx.account.create({
                data: {
                  userId: dbUser.id,
                  type: "oidc",
                  provider,
                  providerAccountId: uid,
                },
              });
            }

            return dbUser;
          });

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
          };
        } catch {
          return null;
        }
      },
    }),
    Credentials({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      // Bootstrap: env-listed emails are promoted to ADMIN on sign-in.
      // After bootstrap the DB role is the source of truth.
      const email = user.email?.toLowerCase();
      if (email && user.id && adminEmails().includes(email)) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: { role: "ADMIN" },
          });
        } catch {
          /* user may not be persisted yet for OAuth; jwt callback re-checks */
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? token.role ?? "CUSTOMER";
      }
      // Re-read role from DB so ADMIN_EMAILS promotion applies immediately.
      if (token.id) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: { role: true },
          });
          if (dbUser) token.role = dbUser.role;
        } catch {
          /* keep token role */
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as string) ?? "CUSTOMER";
      }
      return session;
    },
  },
});
