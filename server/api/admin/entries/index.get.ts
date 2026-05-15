import { prisma } from '../../../utils/prisma'
import { ok } from '../../../utils/resp'
import { requireAdmin } from '../../../utils/admin'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const list = await prisma.entry.findMany({ orderBy: [{ sort: 'asc' }, { id: 'asc' }] })
  return ok(list)
})
