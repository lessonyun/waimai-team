import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const id = Number(q.id || 0)
  if (!id) return fail('参数缺失', 400)

  const item = await prisma.tokenItem.findUnique({ where: { id } })
  if (!item || item.status !== 'active') return ok({ ok: false, message: '口令不存在或已下架' })

  return ok({
    ok: true,
    id,
    // 不返回 rawContent，分享者需进 /use 才能拿到完整口令，门槛就不会被绕过
    coreToken: item.coreToken,
    tokenLabel: item.tokenLabel,
    kind: item.kind,
  })
})
