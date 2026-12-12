import { templatePackAccess } from '../../utils/templatePacks'
import { creemCatalog, creemEnabled, templatePackKey } from '../../utils/creem'
import { paymentMethods } from '../../utils/billing'
import { TEMPLATE_PACKS } from '#shared/templatePacks'

// The template packs and which ones the signed-in account can publish with
export default defineEventHandler(async (event) => {
  const user = event.context.user
  if (!user) return { signedIn: false, earlyAccount: false, all: false, card: false, bank: false, packs: TEMPLATE_PACKS.map(p => ({ id: p.id, owned: false })) }
  const access = await templatePackAccess(event, user.id)
  const methods = await paymentMethods(event).catch(() => ({ bank: false }))
  const catalog = creemEnabled(event) ? await creemCatalog(event).catch(() => null) : null
  return {
    signedIn: true,
    earlyAccount: access.earlyAccount,
    all: access.all,
    bank: !!methods.bank,
    card: !!catalog && TEMPLATE_PACKS.every(p => catalog.byKey[templatePackKey(p.id)]),
    packs: TEMPLATE_PACKS.map(p => ({ id: p.id, owned: access.packs.has(p.id) })),
  }
})
