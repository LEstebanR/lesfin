import {
  deleteAccountForUser,
  throwIfRefused,
  updateAccountForUser,
} from '@/app/dashboard/accounts/domain'
import { noContent, readJson, withApiUser } from '@/lib/api/http'
import { updateAccountBody } from '@/lib/api/schemas'

export const PATCH = withApiUser<{ id: string }>(
  async ({ request, userId, params }) => {
    const patch = updateAccountBody.parse(await readJson(request))
    return updateAccountForUser(userId, params.id, patch)
  }
)

// Only accounts without movements, transfers or debt payments can be
// deleted (422 otherwise); linked subscriptions are unlinked.
export const DELETE = withApiUser<{ id: string }>(
  async ({ userId, params }) => {
    throwIfRefused(await deleteAccountForUser(userId, params.id))
    return noContent()
  }
)
