// A rule of the domain refused the operation (plan limit, blocked category,
// …). The message is written for the end user, so API layers may show it
// as-is (/api/v1 maps it to 422 BUSINESS_RULE). Any other Error is treated
// as an internal failure and its message is never exposed.
export class BusinessRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BusinessRuleError'
  }
}

export type PlanLimitResource =
  | 'accounts'
  | 'debts'
  | 'subscriptions'
  | 'transactions'

// A Free-plan limit refused a create. Still a BusinessRuleError so the REST
// API and MCP keep returning its message; web actions turn it into a typed
// result because React hides thrown messages in production builds.
export class PlanLimitError extends BusinessRuleError {
  constructor(
    readonly resource: PlanLimitResource,
    message: string
  ) {
    super(message)
    this.name = 'PlanLimitError'
  }
}
