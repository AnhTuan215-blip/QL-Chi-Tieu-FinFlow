import { handleApiRequest } from '../../worker/src/router.js'

export async function onRequest({ request, env, params }) {
  const pathSegments = params.path || []
  const path = '/' + pathSegments.join('/')
  return handleApiRequest(request, env.DB, path)
}
