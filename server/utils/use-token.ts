import crypto from 'node:crypto'

const SECRET = process.env.USE_TOKEN_SECRET || 'wmt-use-token-secret-please-set'

/** 签发：sessionKey+tokenId+timestamp 的 HMAC */
export function signUseToken(sessionKey: string, tokenId: number): string {
  const ts = Date.now()
  const payload = `${tokenId}.${ts}`
  const sig = crypto.createHmac('sha256', SECRET).update(`${sessionKey}:${payload}`).digest('hex').slice(0, 24)
  return `${payload}.${sig}`
}

export function verifyUseToken(token: string, sessionKey: string, maxAgeMs = 15 * 60 * 1000): { ok: true; tokenId: number; ts: number } | { ok: false } {
  if (!token) return { ok: false }
  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false }
  const [tidStr, tsStr, sig] = parts
  const tokenId = Number(tidStr)
  const ts = Number(tsStr)
  if (!tokenId || !ts) return { ok: false }
  if (Date.now() - ts > maxAgeMs) return { ok: false }
  const expect = crypto.createHmac('sha256', SECRET).update(`${sessionKey}:${tokenId}.${ts}`).digest('hex').slice(0, 24)
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return { ok: false }
  return { ok: true, tokenId, ts }
}
