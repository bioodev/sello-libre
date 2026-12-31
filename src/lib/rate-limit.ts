/**
 * Limitador de intentos sobre KV (binding SESSION). Ventana fija, no atómica:
 * suficiente para frenar fuerza bruta básica en una demo. Si KV no está disponible
 * no bloquea (fail-open) para no dejar a nadie sin acceso.
 */
async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function rateKey(scope: string, id: string): Promise<string> {
  return `rl:${scope}:${(await sha256Hex(id.toLowerCase())).slice(0, 32)}`
}

export async function isLimited(kv: KVNamespace | undefined, key: string, max: number): Promise<boolean> {
  if (!kv) return false
  try {
    const n = parseInt((await kv.get(key)) ?? '0', 10)
    return n >= max
  } catch {
    return false
  }
}

export async function hit(kv: KVNamespace | undefined, key: string, windowSeconds: number): Promise<void> {
  if (!kv) return
  try {
    const n = parseInt((await kv.get(key)) ?? '0', 10)
    await kv.put(key, String(n + 1), { expirationTtl: Math.max(60, windowSeconds) })
  } catch {
    // fail-open
  }
}

export async function reset(kv: KVNamespace | undefined, key: string): Promise<void> {
  if (!kv) return
  try {
    await kv.delete(key)
  } catch {
    // ignorar
  }
}
