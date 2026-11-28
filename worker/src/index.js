import { handleApiRequest } from './router.js'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/^\/api/, '')
    return handleApiRequest(request, env.DB, path)
  }
}
