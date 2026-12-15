import { TURNSTILE_SECRET_KEY, TURNSTILE_SITE_KEY } from 'astro:env/server'

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/** The form field where the Turnstile widget puts its token. */
export const TURNSTILE_FIELD = 'cf-turnstile-response'

/**
 * Checks with Cloudflare the token the widget gave the visitor. Only with
 * both keys: without the site key the forms show no widget, so asking for a
 * token would refuse everyone. A token works once and for a few minutes.
 */
export async function verifyTurnstile(
  token: FormDataEntryValue | null,
  ip?: string
): Promise<boolean> {
  if (!TURNSTILE_SECRET_KEY || !TURNSTILE_SITE_KEY) return true
  if (typeof token !== 'string' || !token) return false

  const body = new FormData()
  body.set('secret', TURNSTILE_SECRET_KEY)
  body.set('response', token)
  if (ip) body.set('remoteip', ip)

  try {
    const response = await fetch(VERIFY_URL, { method: 'POST', body })
    const result = (await response.json()) as { success?: boolean }
    return result.success === true
  } catch (error) {
    console.error('Turnstile: falha ao verificar o token.', error)
    return false
  }
}
