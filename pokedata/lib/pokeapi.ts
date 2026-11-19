// Cliente leve para a PokéAPI: timeout, novas tentativas e cache em memória.
//
// Por que existe: um `fetch` puro nunca expira sozinho. Se a PokéAPI (ou a rede,
// um bloqueador de anúncios, DNS etc.) deixar a requisição pendurada, a tela fica
// no spinner para sempre. Aqui toda chamada falha em poucos segundos com um erro
// claro, tenta de novo quando vale a pena e não repete o que já foi baixado.

export class PokeApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'PokeApiError'
    this.status = status
  }
}

interface PokeFetchOptions {
  /** Tempo máximo de cada tentativa, em ms (padrão 10s). */
  timeoutMs?: number
  /** Tentativas extras após a primeira (padrão 2). */
  retries?: number
  /** Permite cancelar de fora (ex.: o usuário trocou de Pokémon). */
  signal?: AbortSignal
}

const MAX_CACHE = 300
const cache = new Map<string, unknown>()
const inflight = new Map<string, Promise<unknown>>()

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function attempt<T>(url: string, timeoutMs: number, outer?: AbortSignal): Promise<T> {
  const ctrl = new AbortController()
  const onOuterAbort = () => ctrl.abort()
  outer?.addEventListener('abort', onOuterAbort)
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)

  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new PokeApiError(`PokéAPI respondeu ${res.status}`, res.status)
    return (await res.json()) as T
  } catch (err) {
    if (outer?.aborted) throw err // cancelado de propósito
    if (err instanceof PokeApiError) throw err
    if ((err as Error)?.name === 'AbortError') {
      throw new PokeApiError(`Tempo esgotado ao falar com a PokéAPI (${Math.round(timeoutMs / 1000)}s)`)
    }
    throw new PokeApiError('Não foi possível conectar à PokéAPI')
  } finally {
    clearTimeout(timer)
    outer?.removeEventListener('abort', onOuterAbort)
  }
}

export async function pokeFetch<T = any>(url: string, opts: PokeFetchOptions = {}): Promise<T> {
  const { timeoutMs = 10_000, retries = 2, signal } = opts

  if (cache.has(url)) return cache.get(url) as T
  if (inflight.has(url) && !signal) return inflight.get(url) as Promise<T>

  const run = (async () => {
    let lastErr: unknown
    for (let i = 0; i <= retries; i++) {
      try {
        const data = await attempt<T>(url, timeoutMs, signal)
        if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string)
        cache.set(url, data)
        return data
      } catch (err) {
        lastErr = err
        if (signal?.aborted) throw err
        const status = (err as PokeApiError).status
        // 404/400 não adianta repetir; 429 e 5xx, timeout e queda de rede sim
        if (status && status < 500 && status !== 429) throw err
        if (i < retries) await sleep(600 * (i + 1))
      }
    }
    throw lastErr
  })()

  if (!signal) {
    inflight.set(url, run)
    run.then(
      () => inflight.delete(url),
      () => inflight.delete(url),
    )
  }
  return run
}
