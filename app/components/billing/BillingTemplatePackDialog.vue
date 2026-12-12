<template>
  <AppSheet :open="!!pack" :ui="{ content: 'max-w-md' }" @update:open="(value: boolean) => { if (!value) close() }">
    <template #content>
      <div v-if="pack && info" class="p-6">
        <!-- Paid: the pack is on the account -->
        <div v-if="unlocked" class="text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <UIcon name="i-lucide-badge-check" class="size-7" />
          </div>
          <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.templatePacks.unlocked', { name: packName }) }}</h2>
          <p class="mt-2 text-sm text-ink-muted">{{ t('dashboard.templatePacks.unlockedText') }}</p>
          <UButton class="mt-6" block size="lg" :label="t('dashboard.templatePacks.done')" @click="close" />
        </div>

        <!-- Bank transfer: the VietQR code, checked every few seconds -->
        <div v-else-if="transfer" class="text-center">
          <h2 class="text-lg font-semibold text-ink">{{ t('dashboard.templatePacks.bankTitle', { price: formatVnd(info.price) }) }}</h2>
          <img
            :src="transfer.qrImage"
            :alt="`${transfer.bankName} · ${transfer.accountNumber} · ${transfer.note}`"
            width="540"
            height="540"
            class="mx-auto mt-4 w-full max-w-64 rounded-2xl bg-white ring-1 ring-line"
          >
          <p class="mt-2 text-xs text-ink-muted">{{ t('dashboard.billing.checkout.scan') }}</p>
          <p class="mt-1 text-xs text-ink-faint">{{ transfer.bankName }} · {{ transfer.accountNumber }} · {{ transfer.note }}</p>
          <p v-if="status === 'submitted'" class="mt-4 text-sm text-ink-muted">{{ t('dashboard.templatePacks.waiting') }}</p>
          <div class="mt-5 flex flex-col gap-2">
            <UButton v-if="status !== 'submitted'" block size="lg" :loading="submitting" :label="t('dashboard.templatePacks.sent')" @click="submit" />
            <UButton block color="neutral" variant="ghost" :label="t('dashboard.templatePacks.back')" @click="resetPayment" />
          </div>
        </div>

        <!-- The pack: what's in it and how to pay -->
        <div v-else class="text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-pink-400 text-white">
            <UIcon :name="info.icon" class="size-7" />
          </div>
          <h2 class="mt-4 text-lg font-semibold text-ink">{{ t('dashboard.templatePacks.title', { name: packName }) }}</h2>
          <p class="mt-2 text-sm text-ink-muted">{{ t('dashboard.templatePacks.text', { n: info.templates.length }) }}</p>
          <!-- The pack's templates, swiped sideways: a small preview of each -->
          <ul class="-mx-6 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 pb-2 text-left [scrollbar-width:thin]">
            <li v-for="template in packTemplates" :key="template.id" class="w-28 shrink-0 snap-start">
              <div class="relative aspect-[3/4] overflow-hidden rounded-xl bg-white ring-1 ring-line">
                <SiteTemplateThumbnail lazy :template="template" :scale="0.3" />
              </div>
              <p class="mt-1.5 line-clamp-2 text-xs leading-snug text-ink-soft">{{ t(`dashboard.templates.${template.id}.name`) }}</p>
            </li>
          </ul>
          <div class="mt-6 flex flex-col gap-2">
            <UButton
              v-if="state?.bank"
              block
              size="lg"
              icon="i-lucide-qr-code"
              :loading="starting"
              :label="t('dashboard.templatePacks.payBank', { price: formatVnd(info.price) })"
              @click="startBank"
            />
            <UButton
              v-if="state?.card"
              block
              size="lg"
              :color="state?.bank ? 'neutral' : 'primary'"
              :variant="state?.bank ? 'outline' : 'solid'"
              icon="i-lucide-credit-card"
              :loading="opening"
              :label="t('dashboard.templatePacks.payCard', { price: formatUsd(info.priceUsd) })"
              @click="payByCard(pack)"
            />
            <p v-if="state && !state.bank && !state.card" class="text-sm text-ink-muted">{{ t('dashboard.templatePacks.noPayment') }}</p>
            <p class="text-xs text-ink-faint">{{ t('dashboard.templatePacks.oneTime') }}</p>
            <UButton block color="neutral" variant="outline" icon="i-lucide-gem" :label="t('dashboard.templatePacks.orPlan')" to="/dashboard/upgrade" @click="close" />
            <UButton block color="neutral" variant="ghost" :label="t('dashboard.templatePacks.later')" @click="close" />
          </div>
        </div>
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import { TEMPLATE_PACK_BY_ID } from '#shared/templatePacks'
import { PAGE_TEMPLATES } from '~/data/pageTemplates'
import { formatUsd, formatVnd } from '#shared/plans'

// Publishing a site made from an occasion template (a wedding, love, Tết…)
// without its pack: what the pack holds, and paying for it once by bank
// transfer (VietQR) or card (Creem)
interface Transfer { qrImage: string; bankName: string; accountNumber: string; note: string }

const { t } = useI18n()
const toast = useToast()
const route = useRoute()
const { pack, close: closePrompt } = useTemplatePackPrompt()
const { state, opening, refresh, ensure, payByCard } = useTemplatePacks()

const info = computed(() => (pack.value ? TEMPLATE_PACK_BY_ID[pack.value] : null))
const packTemplates = computed(() => (info.value?.templates ?? []).map(id => PAGE_TEMPLATES.find(item => item.id === id)).filter(item => !!item))
const packName = computed(() => (pack.value ? t(`dashboard.templatePacks.names.${pack.value}`) : ''))

const starting = ref(false)
const submitting = ref(false)
const paymentId = ref<string | null>(null)
const status = ref('pending')
const transfer = ref<Transfer | null>(null)
const unlocked = ref(false)

function resetPayment() {
  paymentId.value = null
  transfer.value = null
  status.value = 'pending'
}

function close() {
  closePrompt()
  resetPayment()
  unlocked.value = false
}

async function startBank() {
  if (!pack.value) return
  starting.value = true
  try {
    const res = await $fetch<{ id: string; status: string; transfer: Transfer | null }>('/api/billing/checkout', {
      method: 'POST',
      body: { templatePack: pack.value, method: 'bank' },
    })
    paymentId.value = res.id
    status.value = res.status
    transfer.value = res.transfer
    useAnalytics().track('begin_checkout', { item_category: 'template_pack', item_name: pack.value, method: 'bank' })
  } catch (error: any) {
    toast.add({ title: t('dashboard.billing.checkout.failed'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    starting.value = false
  }
}

async function submit() {
  if (!paymentId.value) return
  submitting.value = true
  try {
    const res = await $fetch<{ status: string }>(`/api/billing/payments/${paymentId.value}/submit`, { method: 'POST', body: {} })
    status.value = res.status
  } catch (error: any) {
    toast.add({ title: t('dashboard.billing.checkout.failed'), description: error?.data?.statusMessage, color: 'error' })
  } finally {
    submitting.value = false
  }
}

// A bank transfer goes through when SePay sees it (or the admin approves)
async function poll() {
  if (!paymentId.value) return
  const res = await $fetch<{ status: string }>(`/api/billing/payments/${paymentId.value}`)
  if (res.status === 'paid') {
    resetPayment()
    unlocked.value = true
    await refresh()
  } else if (!(status.value === 'submitted' && res.status === 'pending')) {
    status.value = res.status
  }
}
let timer: ReturnType<typeof setInterval> | null = null
watch(paymentId, (id) => {
  if (timer) clearInterval(timer)
  timer = id ? setInterval(() => poll().catch(() => {}), 5000) : null
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

watch(pack, (value) => {
  if (value) {
    ensure()
    useAnalytics().track('template_pack_prompt', { pack: value })
  }
})

// Back from Creem's checkout (?templatePack=): the webhook adds the pack
onMounted(async () => {
  const bought = route.query.templatePack
  if (typeof bought !== 'string' || !TEMPLATE_PACK_BY_ID[bought as keyof typeof TEMPLATE_PACK_BY_ID]) return
  await refresh()
  toast.add({ title: t('dashboard.templatePacks.unlocked', { name: t(`dashboard.templatePacks.names.${bought}`) }), description: t('dashboard.templatePacks.unlockedText'), color: 'success' })
  navigateTo({ query: { ...route.query, templatePack: undefined } }, { replace: true })
})
</script>
