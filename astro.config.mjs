import cloudflare from '@astrojs/cloudflare'
import { defineConfig, envField } from 'astro/config'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'

if (existsSync('.env')) loadEnvFile('.env')
const site = process.env.SITE_URL || undefined
if (
  site &&
  (new URL(site).protocol !== 'https:' || new URL(site).pathname !== '/')
) {
  throw new Error(
    'SITE_URL deve ser a origem HTTPS do domínio definitivo, sem subdiretórios.'
  )
}

// https://astro.build/config
export default defineConfig({
  site,
  trailingSlash: 'ignore',
  // Pages are rendered on each visit by a Cloudflare Worker, reading the
  // Todapata API (see src/lib/api.ts). Only pages without content are prerendered.
  output: 'server',
  // The site's own images (slides, placeholder) are resized and converted by
  // the Worker's Cloudflare Images binding, once per size (then cached). The
  // API's photos skip it: the Todapata API stores them ready for the web.
  adapter: cloudflare({ imageService: 'cloudflare-binding' }),
  // No sessions: the site has no login and stores nothing per visitor.
  session: false,
  env: {
    schema: {
      // Read from the Worker's env at runtime (the address from wrangler.jsonc,
      // the key from a secret): never inlined, never in the browser bundles.
      TODAPATA_API_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      TODAPATA_API_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      // Cloudflare Turnstile on the public forms. The site key is public (it
      // goes in the page), read at runtime like the API address; the secret
      // key is a Worker secret. Without them the forms work without it.
      TURNSTILE_SITE_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      TURNSTILE_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
  },
})
