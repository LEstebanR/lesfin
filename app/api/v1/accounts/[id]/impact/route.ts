import { getAccountImpactForUser } from '@/app/dashboard/accounts/domain'
import { withApiUser } from '@/lib/api/http'

// What archiving/deleting the account would affect, to show before asking
// for confirmation.
export const GET = withApiUser<{ id: string }>(async ({ userId, params }) =>
  getAccountImpactForUser(userId, params.id)
)
