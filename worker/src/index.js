import { handleApiRequest } from './router.js'

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url)
      if (url.pathname.startsWith('/api')) {
        const path = url.pathname.replace(/^\/api/, '') || '/'
        return await handleApiRequest(request, env?.DB, path)
      }
      if (env?.ASSETS) {
        return await env.ASSETS.fetch(request)
      }
      return new Response('Not Found', { status: 404 })
    } catch (e) {
      return new Response(JSON.stringify({ error: e?.message || String(e) }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      })
    }
  }
}
