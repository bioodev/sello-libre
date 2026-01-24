import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import * as schema from '@/db/schema'

// Get the auth instance with the secret from context
export function getAuth(secret?: string) {
  return betterAuth({
    database: drizzleAdapter(schema, {
      provider: 'sqlite',
    }),
    secret: secret || 'dev-secret-change-in-production-min-32-chars-long',
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 días
      updateAge: 60 * 60 * 24, // 1 día
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    advanced: {
      cookiePrefix: 'netlabel',
      crossSubDomainCookies: {
        enabled: false,
      },
      generateId: () => crypto.randomUUID(),
    },
  })
}

// Default auth instance (for non-server contexts)
export const auth = getAuth()

export type Session = typeof auth.$Infer.Session
export type User = typeof auth.$Infer.User
