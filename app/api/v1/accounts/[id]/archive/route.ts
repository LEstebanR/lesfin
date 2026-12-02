import {
  archiveAccountForUser,
  throwIfRefused,
} from '@/app/dashboard/accounts/domain'
import { noContent, readJson, withApiUser } from '@/lib/api/http'
import { emptyBody } from '@/lib/api/schemas'

export const POST = withApiUser<{ id: string }>(
  async ({ request, userId, params }) => {
    emptyBody.parse(await readJson(request))
    throwIfRefused(await archiveAccountForUser(userId, params.id))
    return noContent()
  }
)
