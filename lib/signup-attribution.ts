import { attributionFromCookieHeader } from '@/lib/attribution'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

type AttributionStore = Pick<typeof prisma.acquisitionAttribution, 'create'>

// Runs from better-auth's user.create.after hook, so only on the first
// signup. It never throws: losing the attribution must not block the signup.
export async function recordSignupAttribution(
  userId: string,
  headers: Headers | null | undefined,
  store: AttributionStore = prisma.acquisitionAttribution
): Promise<void> {
  const touch = attributionFromCookieHeader(headers?.get('cookie'))
  if (!touch) return

  try {
    await store.create({
      data: { ...touch, userId, firstSeenAt: new Date(touch.firstSeenAt) },
    })
  } catch (error) {
    const alreadyRecorded =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    if (!alreadyRecorded) {
      console.error('[attribution] could not save signup attribution', error)
    }
  }
}
