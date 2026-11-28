import { handleApiRequest } from './router.js'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api')) {
      const path = url.pathname.replace(/^\/api/, '')
      return handleApiRequest(request, env.DB, path)
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Not Found', { status: 404 })
  }
}
