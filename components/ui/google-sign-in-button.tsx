'use client'

import { useLanguage } from '@/components/language-provider'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'
import { NEW_USER_CALLBACK_URL } from '@/lib/posthog'
import { useState } from 'react'

export function GoogleSignInButton() {
  const { t } = useLanguage()
  const [isLoading, setIsLoading] = useState(false)

  const handleClick = async () => {
    setIsLoading(true)
    await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/dashboard',
      newUserCallbackURL: NEW_USER_CALLBACK_URL,
    })
  }

  return (
    <Button className="w-full" onClick={handleClick} disabled={isLoading}>
      {isLoading ? t('auth.redirectingToGoogle') : t('auth.continueWithGoogle')}
    </Button>
  )
}
