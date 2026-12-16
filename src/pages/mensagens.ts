import type { APIContext, APIRoute } from 'astro'
import { sendMessage, type VisitorInfo } from '../lib/api'
import { TURNSTILE_FIELD, verifyTurnstile } from '../lib/turnstile'

/** The fields each form may send; anything else is dropped. */
const FIELDS = {
  story: [
    'name',
    'contact',
    'animalName',
    'body',
    'acceptsTerms',
  ],
  site: ['name', 'contact', 'body'],
  adoption: ['name', 'contact', 'animalId'],
  community: [
    'name',
    'contact',
    'animalName',
    'animalLocation',
    'animalAge',
    'animalNeutered',
    'animalDisability',
    'body',
    'acceptsTerms',
  ],
} as const

type Kind = keyof typeof FIELDS

const isKind = (value: unknown): value is Kind =>
  typeof value === 'string' && Object.hasOwn(FIELDS, value)

/**
 * Where each form lives (the page the visitor returns to without JavaScript).
 * An adoption returns to its page, with the animal in the address.
 */
function pageOf(kind: Kind, form: FormData): string {
  if (kind === 'story') return '/historias-felizes/enviar/'
  if (kind === 'site') return '/sobre-o-site/'
  if (kind === 'community') return '/animais/divulgar/'
  const id = String(form.get('animalId') ?? '')
  return /^[A-Za-z0-9_-]{1,32}$/.test(id) ? `/adotar/?animal=${id}` : '/animais/'
}

/**
 * Receives the site's forms and passes them on to the NGO's inbox in the
 * Todapata panel (the API key stays on the server). With JavaScript the form
 * asks for JSON; without it, the visitor goes back to the form page with the
 * result in the address.
 */
export const POST: APIRoute = async (context) => {
  const { request, redirect } = context
  const wantsJson = request.headers
    .get('accept')
    ?.includes('application/json')

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return new Response(null, { status: 400 })
  }

  const kind = form.get('kind')
  if (!isKind(kind)) return new Response(null, { status: 400 })

  const answer = (result: { ok: true } | { ok: false; message: string }) => {
    if (wantsJson) {
      return Response.json(result, { status: result.ok ? 200 : 400 })
    }
    const params = new URLSearchParams(
      result.ok ? { enviado: '1' } : { erro: result.message }
    )
    const page = pageOf(kind, form)
    return redirect(`${page}${page.includes('?') ? '&' : '?'}${params}`, 303)
  }

  // Hidden from people: only bots fill it in. Pretend it worked.
  if (String(form.get('site') ?? '').trim()) return answer({ ok: true })

  const visitor = visitorInfo(context)
  // Cloudflare Turnstile: the widget of the form proves a person sent it.
  if (!(await verifyTurnstile(form.get(TURNSTILE_FIELD), visitor.ip))) {
    return answer({
      ok: false,
      message:
        'Não conseguimos confirmar que o envio foi feito por uma pessoa. Aguarde a verificação abaixo do formulário e tente de novo.',
    })
  }

  const body = new FormData()
  body.set('kind', kind)
  for (const field of FIELDS[kind]) {
    const value = form.get(field)
    if (typeof value === 'string') body.set(field, value)
  }
  const files =
    kind === 'story'
      ? ['afterPhoto', 'beforePhoto']
      : kind === 'site' || kind === 'community'
        ? ['attachment1', 'attachment2']
        : []
  for (const field of files) {
    const photo = form.get(field)
    if (photo instanceof File && photo.size > 0) body.set(field, photo)
  }

  return answer(await sendMessage(body, visitor))
}

/** Where Cloudflare says the connection comes from (absent in development). */
interface CloudflareProperties {
  city?: string
  region?: string
  regionCode?: string
  country?: string
  asOrganization?: string
  latitude?: string
  longitude?: string
}

function visitorInfo(context: APIContext): VisitorInfo {
  const { request } = context
  let ip: string | undefined
  try {
    // A getter that throws where the adapter cannot tell the address.
    ip = context.clientAddress
  } catch {
    ip = request.headers.get('cf-connecting-ip') ?? undefined
  }
  const cf = (request as Request & { cf?: CloudflareProperties }).cf
  return {
    ip,
    userAgent: request.headers.get('user-agent') ?? undefined,
    // The first, preferred language: "pt-BR,pt;q=0.9,en;q=0.8" → "pt-BR".
    language: request.headers.get('accept-language')?.split(',')[0]?.split(';')[0],
    city: cf?.city,
    region: cf?.region,
    country: cf?.country,
    network: cf?.asOrganization,
    latitude: cf?.latitude,
    longitude: cf?.longitude,
  }
}
