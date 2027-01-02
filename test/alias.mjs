// Resuelve el alias `@/` y los imports sin extensión para ejecutar las rutas con `node --test`.
import { existsSync, statSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

const SRC = new URL('../src/', import.meta.url)

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isAlias = specifier.startsWith('@/')
    const isLocal = specifier.startsWith('.') && context.parentURL?.startsWith(SRC.href)
    if (!isAlias && !isLocal) return nextResolve(specifier, context)

    const base = isAlias ? new URL(specifier.slice(2), SRC) : new URL(specifier, context.parentURL)
    const found = ['', '.ts', '/index.ts']
      .map((suffix) => new URL(base.href + suffix))
      .find((url) => existsSync(url) && statSync(fileURLToPath(url)).isFile())
    return nextResolve(found ? found.href : specifier, context)
  },
})
