// Domain logic for this feature, parameterised by userId. Lives outside the
// 'use server' actions file on purpose: every export of a 'use server'
// module is a potential Server Action endpoint, and these functions trust
// the userId they receive. Callers (Server Actions, /api/v1, MCP) must pass
// the userId of an authenticated session.
import {
  type AccountImpact,
  type AccountLifecycleError,
  getArchiveError,
  getDeleteError,
  getRestoreError,
} from '@/lib/account-lifecycle'
import { BusinessRuleError, PlanLimitError } from '@/lib/errors'
import {
  FREE_LIMITS,
  getUserPlan,
  reconcileAccountLocks,
} from '@/lib/plan-limits'
import { prisma } from '@/lib/prisma'
import { finiteAmount, optionalString, requiredString } from '@/lib/validation'
import { type Prisma } from '@prisma/client'
import { z } from 'zod'

export const accountTypeSchema = z.enum(['cash', 'savings', 'caja'])

const createAccountSchema = z.object({
  accountName: requiredString,
  accountType: accountTypeSchema,
  initialBalance: finiteAmount,
  description: optionalString,
  color: optionalString,
  logoUrl: optionalString,
  icon: optionalString,
})

export const updateAccountSchema = z.object({
  name: requiredString,
  type: accountTypeSchema,
  description: z.string().nullable(),
  color: z.string().nullable(),
  logoUrl: z.string().nullable(),
  icon: z.string().nullable(),
})

export async function getAccountsForUser(userId: string) {
  const plan = await getUserPlan(userId)
  await reconcileAccountLocks(userId, plan)

  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })

  return accounts.map((account) => ({
    ...account,
    initialBalance: Number(account.initialBalance),
    currentBalance: Number(account.currentBalance),
  }))
}

export type CreateAccountInput = z.input<typeof createAccountSchema>

export async function createAccountForUser(
  userId: string,
  input: CreateAccountInput
) {
  const plan = await getUserPlan(userId)
  if (plan !== 'PRO') {
    const activeCount = await prisma.account.count({
      where: { userId, isArchived: false },
    })
    if (activeCount >= FREE_LIMITS.accounts) {
      throw new PlanLimitError(
        'accounts',
        `Free plan is limited to ${FREE_LIMITS.accounts} accounts. Upgrade to Pro for unlimited accounts.`
      )
    }
  }

  const {
    accountName,
    accountType,
    initialBalance,
    description,
    color,
    logoUrl,
    icon,
  } = createAccountSchema.parse(input)

  const account = await prisma.account.create({
    data: {
      userId,
      name: accountName,
      type: accountType,
      initialBalance,
      currentBalance: initialBalance,
      description,
      color,
      logoUrl,
      icon,
    },
  })

  return {
    ...account,
    initialBalance: Number(account.initialBalance),
    currentBalance: Number(account.currentBalance),
  }
}

export type AccountPatch = Partial<z.input<typeof updateAccountSchema>>

// Partial update: any field left out of `patch` keeps its current value.
export async function updateAccountForUser(
  userId: string,
  id: string,
  patch: AccountPatch
) {
  const existing = await prisma.account.findFirstOrThrow({
    where: { id, userId },
  })

  const validated = updateAccountSchema.parse({
    name: patch.name ?? existing.name,
    type: patch.type ?? existing.type,
    description:
      'description' in patch ? patch.description : existing.description,
    color: 'color' in patch ? patch.color : existing.color,
    logoUrl: 'logoUrl' in patch ? patch.logoUrl : existing.logoUrl,
    icon: 'icon' in patch ? patch.icon : existing.icon,
  })

  const account = await prisma.account.update({
    where: { id },
    data: validated,
  })

  return {
    ...account,
    initialBalance: Number(account.initialBalance),
    currentBalance: Number(account.currentBalance),
  }
}

export type AccountActionResult =
  | { ok: true }
  | { ok: false; error: AccountLifecycleError }

export const ARCHIVED_ACCOUNT_MESSAGE =
  'This account is archived. Restore it or pick another account.'

export const LOCKED_SOURCE_MESSAGE =
  'This account is locked on the Free plan. Upgrade to Pro or archive another account to use it.'

// The account money moves in or out of must belong to the user, not be
// archived and not be locked by the plan (accounts over the Free limit are
// read-only). The UI hides those, this enforces it for the API and MCP too.
// `keepArchivedIds` lets an edit keep pointing at the archived account the
// movement already belongs to.
export async function assertUsableAccount(
  tx: Prisma.TransactionClient,
  userId: string,
  id: string,
  keepArchivedIds: (string | null | undefined)[] = []
) {
  const account = await tx.account.findFirstOrThrow({ where: { id, userId } })
  if (account.isArchived && !keepArchivedIds.includes(id)) {
    throw new BusinessRuleError(ARCHIVED_ACCOUNT_MESSAGE)
  }
  if (account.lockedByPlan) throw new BusinessRuleError(LOCKED_SOURCE_MESSAGE)
  return account
}

// Serializes lifecycle changes per user: locks every account row of the user
// for the rest of the transaction, so concurrent archive/restore/delete calls
// see each other's effects, and a concurrent movement (which updates the
// account balance row) can't slip in between the history check and a delete.
async function lockUserAccounts(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "Account" WHERE "userId" = ${userId} FOR UPDATE`
}

function getOwnedAccount(
  tx: Prisma.TransactionClient,
  userId: string,
  id: string
) {
  return tx.account.findFirstOrThrow({
    where: { id, userId },
    select: { id: true, isArchived: true, currentBalance: true },
  })
}

function countActiveAccounts(tx: Prisma.TransactionClient, userId: string) {
  return tx.account.count({ where: { userId, isArchived: false } })
}

async function loadAccountImpact(
  tx: Prisma.TransactionClient,
  id: string,
  balance: number
): Promise<AccountImpact> {
  const [transactions, transfers, debtPayments, subscriptions] =
    await Promise.all([
      tx.transaction.count({ where: { accountId: id } }),
      tx.transfer.count({
        where: { OR: [{ fromAccountId: id }, { toAccountId: id }] },
      }),
      tx.debtPayment.count({ where: { accountId: id } }),
      tx.subscription.count({ where: { accountId: id } }),
    ])
  return { balance, transactions, transfers, debtPayments, subscriptions }
}

export async function getAccountImpactForUser(userId: string, id: string) {
  const account = await getOwnedAccount(prisma, userId, id)
  return loadAccountImpact(prisma, id, Number(account.currentBalance))
}

export async function archiveAccountForUser(
  userId: string,
  id: string
): Promise<AccountActionResult> {
  return prisma.$transaction(async (tx) => {
    await lockUserAccounts(tx, userId)
    const account = await getOwnedAccount(tx, userId, id)
    const error = getArchiveError({
      isArchived: account.isArchived,
      activeCount: await countActiveAccounts(tx, userId),
    })
    if (error) return { ok: false, error } as const

    await tx.account.update({
      where: { id },
      data: { isArchived: true, lockedByPlan: false },
    })
    return { ok: true } as const
  })
}

export async function restoreAccountForUser(
  userId: string,
  id: string
): Promise<AccountActionResult> {
  const plan = await getUserPlan(userId)
  return prisma.$transaction(async (tx) => {
    await lockUserAccounts(tx, userId)
    const account = await getOwnedAccount(tx, userId, id)
    const error = getRestoreError({
      isArchived: account.isArchived,
      activeCount: await countActiveAccounts(tx, userId),
      limit: plan === 'PRO' ? null : FREE_LIMITS.accounts,
    })
    if (error) return { ok: false, error } as const

    await tx.account.update({
      where: { id },
      data: { isArchived: false },
    })
    return { ok: true } as const
  })
}

export async function deleteAccountForUser(
  userId: string,
  id: string
): Promise<AccountActionResult> {
  return prisma.$transaction(async (tx) => {
    await lockUserAccounts(tx, userId)
    const account = await getOwnedAccount(tx, userId, id)

    // Deleting an active account removes it from the active set just like
    // archiving does, so the same "keep one active account" rule applies.
    if (!account.isArchived) {
      const archiveError = getArchiveError({
        isArchived: false,
        activeCount: await countActiveAccounts(tx, userId),
      })
      if (archiveError) return { ok: false, error: archiveError } as const
    }

    const impact = await loadAccountImpact(
      tx,
      id,
      Number(account.currentBalance)
    )
    const error = getDeleteError(impact)
    if (error) return { ok: false, error } as const

    await tx.account.delete({ where: { id } })
    return { ok: true } as const
  })
}

// User-facing text for each lifecycle refusal, for callers that surface it
// directly (the mobile API). The web UI maps the code to its own copy.
export const ACCOUNT_LIFECYCLE_MESSAGES: Record<AccountLifecycleError, string> =
  {
    already_archived: 'This account is already archived.',
    not_archived: 'This account is not archived.',
    last_active_account:
      "You can't archive or delete your only active account.",
    plan_limit: `Free plan is limited to ${FREE_LIMITS.accounts} active accounts. Archive another one or upgrade to Pro to restore it.`,
    has_history:
      "This account has movements, transfers or debt payments and can't be deleted. Archive it instead.",
  }

// Turns a refused lifecycle result into a BusinessRuleError (422 in the API).
export function throwIfRefused(result: AccountActionResult) {
  if (!result.ok) {
    throw new BusinessRuleError(ACCOUNT_LIFECYCLE_MESSAGES[result.error])
  }
}
