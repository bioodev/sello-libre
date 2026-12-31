import type { APIRoute } from 'astro'
import { json } from '@/lib/security'

// Estado de sesión para el cliente (la cookie es httpOnly y no se puede leer desde JS).
export const GET: APIRoute = async ({ locals }) => {
  const user = locals.user
  return json(
    user
      ? { authenticated: true, user: { email: user.email, role: user.role } }
      : { authenticated: false, user: null },
  )
}
