import { prisma } from '../../../utils/prisma'
import { ok } from '../../../utils/resp'
import { requireAdmin } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const list = await prisma.activity.findMany({ orderBy: { sort: 'asc' } })
  return ok(list)
})
