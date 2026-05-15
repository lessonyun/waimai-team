import { prisma } from '../../utils/prisma'
import { ok } from '../../utils/resp'

export default defineEventHandler(async () => {
  const items = await prisma.entry.findMany({
    where: { enabled: true },
    orderBy: [{ sort: 'asc' }, { id: 'asc' }],
  })
  return ok(items.map((i) => ({
    id: i.id,
    title: i.title,
    subtitle: i.subtitle,
    variant: i.variant,
    action: i.action,
    jumpUrl: i.jumpUrl,
    copyContent: i.copyContent,
    openInNew: i.openInNew,
    icon: i.icon,
  })))
})
