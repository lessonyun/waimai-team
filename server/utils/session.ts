import crypto from 'node:crypto'
import type { H3Event } from 'h3'
import { getCookie, setCookie, getRequestHeader, getRequestIP } from 'h3'

const COOKIE_NAME = 'wmt_sid'

export function getClientIP(event: H3Event): string {
  const h = getRequestHeader
  return (
    h(event, 'x-forwarded-for')?.split(',')[0]?.trim() ||
    h(event, 'x-real-ip') ||
    h(event, 'cf-connecting-ip') ||
    getRequestIP(event, { xForwardedFor: true }) ||
    '0.0.0.0'
  )
}

export function maskIP(ip: string): string {
  if (!ip) return '0.*.*.0'
  if (ip.includes(':')) {
    // IPv6 简单处理
    return ip.split(':').slice(0, 2).join(':') + ':***'
  }
  const parts = ip.split('.')
  if (parts.length !== 4) return ip
  return `${parts[0]}.*.*.${parts[3]}`
}

export function getOrCreateSessionKey(event: H3Event): string {
  let sid = getCookie(event, COOKIE_NAME)
  if (!sid) {
    sid = crypto.randomBytes(16).toString('hex')
    setCookie(event, COOKIE_NAME, sid, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 180, // 180 天
    })
  }
  return sid
}

/** 结合 cookie + ip 提升防刷稳定性 */
export function getActorFingerprint(event: H3Event): { sessionKey: string; ip: string; ipMasked: string } {
  const sessionKey = getOrCreateSessionKey(event)
  const ip = getClientIP(event)
  return { sessionKey, ip, ipMasked: maskIP(ip) }
}
