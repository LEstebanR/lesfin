import { expo } from '@better-auth/expo'
import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'

import { prisma } from './prisma'
import { recordSignupAttribution } from './signup-attribution'
import { siteUrl } from './site'

export const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.NODE_ENV === 'production' ? siteUrl : 'http://localhost:3000')

const trustedOrigins = [
  baseURL,
  siteUrl,
  // Apex 308s to www; keep it trusted while that redirect exists.
  'https://lesfin.app',
  'https://personal-finances-chi.vercel.app',
  'https://personal-finances-lestebanrs-projects.vercel.app',
  'https://personal-finances-git-main-lestebanrs-projects.vercel.app',
  // Mobile app deep-link scheme (apps/mobile). The expo() plugin adds exp://
  // automatically in development for Expo Go.
  'lesfin://',
]

export const auth = betterAuth({
  baseURL,
  trustedOrigins,
  plugins: [expo()],
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  account: {
    modelName: 'authAccount',
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          await recordSignupAttribution(
            user.id,
            context?.request?.headers ?? context?.headers
          )
        },
      },
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
})
