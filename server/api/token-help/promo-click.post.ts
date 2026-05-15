import { prisma } from '../../utils/prisma'
import { ok, fail } from '../../utils/resp'
import { readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const id = Number(body?.id || 0)
  if (!id) return fail('参数缺失', 400)

  await prisma.promo.update({
    where: { id },
    data: { clickCount: { increment: 1 } },
  }).catch(() => null)

  return ok({ ok: true })
})
