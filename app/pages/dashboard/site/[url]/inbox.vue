<template>
  <UDashboardPanel id="site-inbox">
    <template #header>
      <DashboardNavbar :mobile-title="t('dashboard.inbox.title')">
        <template #title>
          <SiteBreadcrumb :username="username" :page="t('dashboard.inbox.title')" />
        </template>
        <template #right>
          <UButton
            :to="`/dashboard/site/${username}`"
            color="neutral"
            variant="outline"
            icon="i-lucide-pencil"
            :label="t('dashboard.inbox.editSite')"
            size="sm"
            :ui="{ label: 'max-lg:hidden' }"
          />
        </template>
      </DashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-5xl space-y-4 py-2 sm:py-4">
        <div class="flex items-end justify-between gap-3">
          <div>
            <h1 class="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{{ t('dashboard.inbox.title') }}</h1>
            <p class="mt-1 text-sm text-ink-muted">
              <template v-if="!loading">{{ t('dashboard.inbox.unreadCount', { n: unread }, unread) }}</template>
            </p>
          </div>
          <div v-if="view === 'requests' && requests.length" class="flex flex-wrap items-center justify-end gap-2">
          <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-download" :label="t('dashboard.inbox.exportCsv')" :ui="{ label: 'max-sm:hidden' }" @click="exportRequestsCsv" />
          <div class="inline-flex rounded-full bg-sand p-0.5">
            <button
              v-for="option in filters"
              :key="option.value"
              type="button"
              class="rounded-full px-3 py-1 text-sm transition-colors"
              :class="filter === option.value ? 'bg-paper font-medium text-ink shadow-sm' : 'text-ink-muted hover:text-ink'"
              @click="filter = option.value"
            >
              {{ option.label }}
            </button>
          </div>
          </div>
        </div>

        <!-- Requests and orders, newsletter subscribers, or the 3D room's guestbook -->
        <div class="flex gap-1 border-b border-line">
          <button
            v-for="tab in views"
            :key="tab.value"
            type="button"
            class="-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm transition-colors"
            :class="view === tab.value ? 'border-ink font-medium text-ink' : 'border-transparent text-ink-muted hover:text-ink'"
            @click="setView(tab.value)"
          >
            <UIcon :name="tab.icon" class="size-4" />
            {{ tab.label }}
          </button>
        </div>

        <!-- Replies to an invitation, counted -->
        <div v-if="view === 'requests' && rsvp.replies" class="grid grid-cols-3 gap-2">
          <div v-for="stat in rsvpStats" :key="stat.label" class="rounded-2xl bg-sand px-4 py-3">
            <p class="text-2xl font-semibold tabular-nums text-ink">{{ stat.value }}</p>
            <p class="text-xs text-ink-muted">{{ stat.label }}</p>
          </div>
        </div>

        <!-- Get new requests on the phone -->
        <TelegramConnect compact />

        <SiteGuestbook v-if="view === 'guestbook'" :username="username" />

        <!-- Newsletter subscribers: emails to copy or download -->
        <template v-else-if="view === 'subscribers'">
          <div v-if="!subscribers.length" class="flex flex-col items-center rounded-3xl bg-sand px-6 py-14 text-center">
            <span class="flex size-12 items-center justify-center rounded-full bg-paper ring-1 ring-line">
              <UIcon name="i-lucide-mail-plus" class="size-5 text-ink-soft" />
            </span>
            <h3 class="mt-4 font-medium text-ink">{{ t('dashboard.inbox.subscribersEmptyTitle') }}</h3>
            <p class="mt-1 max-w-sm text-sm text-ink-muted">{{ t('dashboard.inbox.subscribersEmptyText') }}</p>
          </div>
          <div v-else class="overflow-hidden rounded-3xl bg-paper ring-1 ring-line">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
              <p class="text-sm text-ink-muted">{{ t('dashboard.inbox.subscribersCount', { n: subscribers.length }, subscribers.length) }}</p>
              <div class="flex flex-wrap gap-1.5">
                <UButton size="xs" color="neutral" variant="outline" :icon="copiedAll ? 'i-lucide-check' : 'i-lucide-copy'" :label="copiedAll ? t('dashboard.inbox.copied') : t('dashboard.inbox.copyEmails')" @click="copyEmails" />
                <UButton size="xs" icon="i-lucide-download" :label="t('dashboard.inbox.exportCsv')" @click="exportCsv" />
              </div>
            </div>
            <ul class="divide-y divide-line">
              <li v-for="item in subscribers" :key="item.id" class="flex items-center gap-3 px-4 py-2.5">
                <UIcon name="i-lucide-mail" class="size-4 shrink-0 text-ink-muted" />
                <a :href="`mailto:${item.data.email}`" class="min-w-0 flex-1 truncate text-sm text-ink hover:underline">{{ item.data.email }}</a>
                <span class="shrink-0 text-xs text-ink-muted">{{ formatWhen(item.createdAt) }}</span>
                <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-trash-2" :aria-label="t('common.delete')" @click="remove(item)" />
              </li>
            </ul>
          </div>
        </template>

        <div v-else-if="loading" class="divide-y divide-line overflow-hidden rounded-3xl bg-paper ring-1 ring-line">
          <div v-for="i in 3" :key="i" class="space-y-2 p-4">
            <USkeleton class="h-4 w-40" />
            <USkeleton class="h-3 w-64" />
          </div>
        </div>

        <!-- Empty -->
        <div v-else-if="!requests.length" class="flex flex-col items-center rounded-3xl bg-sand px-6 py-14 text-center">
          <span class="flex size-12 items-center justify-center rounded-full bg-paper ring-1 ring-line">
            <UIcon name="i-lucide-inbox" class="size-5 text-ink-soft" />
          </span>
          <h3 class="mt-4 font-medium text-ink">{{ t('dashboard.inbox.emptyTitle') }}</h3>
          <p class="mt-1 max-w-sm text-sm text-ink-muted">{{ t('dashboard.inbox.emptyText') }}</p>
          <UButton :to="`/dashboard/site/${username}`" class="mt-5" size="sm" icon="i-lucide-plus" :label="t('dashboard.inbox.addForm')" />
        </div>

        <ul v-else class="divide-y divide-line overflow-hidden rounded-3xl bg-paper ring-1 ring-line">
          <li v-if="!visible.length" class="p-6 text-center text-sm text-ink-muted">{{ filter === 'orders' ? t('dashboard.inbox.noOpenOrders') : t('dashboard.inbox.noUnread') }}</li>
          <li v-for="item in visible" :key="item.id" class="p-4" :class="!item.read && 'bg-sand/40'">
            <div class="flex items-start gap-3">
              <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="item.read ? 'bg-transparent' : 'bg-ink'" />
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p class="flex flex-wrap items-center gap-2 font-medium text-ink">
                    <!-- A "yes" to the page's question: no name, just the answer -->
                    <template v-if="item.data.kind === 'answer'">💘 {{ t('dashboard.inbox.answerYes') }}</template>
                    <template v-else>{{ item.data.name }}</template>
                    <!-- What kind of request -->
                    <span v-if="kindChip(item.data)" class="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-xs font-medium text-ink-soft ring-1 ring-line">
                      <UIcon :name="kindChip(item.data)!.icon" class="size-3" />
                      {{ kindChip(item.data)!.label }}
                    </span>
                    <span
                      v-if="item.data.kind === 'rsvp'"
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1"
                      :class="item.data.attending === 'yes' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-sand text-ink-muted ring-line'"
                    >
                      <UIcon :name="item.data.attending === 'yes' ? 'i-lucide-check' : 'i-lucide-x'" class="size-3" />
                      {{ item.data.attending === 'yes' ? t('dashboard.inbox.rsvpYes') : t('dashboard.inbox.rsvpNo') }}
                    </span>
                    <span v-if="item.data.kind === 'order'" class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                      <UIcon name="i-lucide-shopping-bag" class="size-3" />
                      {{ t('dashboard.inbox.order', { code: item.data.code }) }}
                    </span>
                  </p>
                  <p class="text-xs text-ink-muted">{{ formatWhen(item.createdAt) }}</p>
                </div>

                <!-- Order -->
                <div v-if="item.data.kind === 'order'" class="mt-2 rounded-lg bg-sand/60 px-3 py-2.5 text-sm">
                  <div class="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p class="font-medium text-ink">{{ item.data.product }} <span class="text-ink-muted">× {{ item.data.quantity }}</span></p>
                    <p v-if="item.data.total" class="font-semibold tabular-nums text-ink">{{ item.data.total }}</p>
                  </div>
                  <p class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-ink-soft">
                    <span class="inline-flex items-center gap-1">
                      <UIcon :name="item.data.payment === 'transfer' ? 'i-lucide-landmark' : 'i-lucide-truck'" class="size-3.5" />
                      {{ item.data.payment === 'transfer' ? t('dashboard.inbox.payTransfer') : t('dashboard.inbox.payCod') }}
                    </span>
                    <span v-if="item.data.address" class="inline-flex items-start gap-1"><UIcon name="i-lucide-map-pin" class="mt-0.5 size-3.5 shrink-0" />{{ item.data.address }}</span>
                  </p>
                </div>
                <!-- The question they said yes to -->
                <p v-if="item.data.kind === 'answer' && item.data.question" class="mt-1 text-sm text-ink-soft">“{{ item.data.question }}”</p>
                <!-- What they picked from the price list -->
                <p v-if="item.data.service" class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-sand/70 px-2.5 py-1 text-sm font-medium text-ink">
                  <UIcon :name="item.data.kind === 'stay' ? 'i-lucide-bed-double' : 'i-lucide-sparkles'" class="size-3.5 text-ink-muted" />
                  {{ item.data.service }}
                </p>
                <!-- Booking details -->
                <p v-if="item.data.date || item.data.time || item.data.guests" class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                  <span v-if="item.data.date && item.data.checkout" class="inline-flex items-center gap-1">
                    <UIcon name="i-lucide-calendar-range" class="size-3.5" />{{ formatDate(item.data.date) }} → {{ formatDate(item.data.checkout) }}
                    <span class="text-ink-muted">· {{ t('dashboard.inbox.nights', { n: nights(item.data) }, nights(item.data)) }}</span>
                  </span>
                  <span v-else-if="item.data.date" class="inline-flex items-center gap-1"><UIcon name="i-lucide-calendar" class="size-3.5" />{{ formatDate(item.data.date) }}</span>
                  <span v-if="item.data.time" class="inline-flex items-center gap-1"><UIcon name="i-lucide-clock" class="size-3.5" />{{ item.data.time }}</span>
                  <span v-if="item.data.guests" class="inline-flex items-center gap-1"><UIcon name="i-lucide-users" class="size-3.5" />{{ t('dashboard.inbox.guests', { n: Number(item.data.guests) }, Number(item.data.guests)) }}</span>
                </p>
                <p v-if="item.data.message" class="mt-2 whitespace-pre-line text-sm text-ink">{{ item.data.message }}</p>

                <div class="mt-3 flex flex-wrap items-center gap-1.5">
                  <UButton v-if="item.data.phone" :to="`tel:${item.data.phone.replace(/\s+/g, '')}`" size="xs" icon="i-lucide-phone" :label="item.data.phone" />
                  <UButton v-if="item.data.email" :to="`mailto:${item.data.email}`" size="xs" color="neutral" variant="outline" icon="i-lucide-mail" :label="item.data.email" />
                  <div class="flex-1" />
                  <!-- Where the order is (paid plans; free shows the prompt) -->
                  <USelect
                    v-if="item.data.kind === 'order'"
                    :model-value="item.status ?? 'new'"
                    :items="statusItems"
                    size="xs"
                    class="w-40"
                    :ui="{ base: statusClass(item.status) }"
                    @update:model-value="setStatus(item, $event as OrderStatus)"
                  />
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    :icon="item.read ? 'i-lucide-mail' : 'i-lucide-mail-open'"
                    :label="item.read ? t('dashboard.inbox.markUnread') : t('dashboard.inbox.markRead')"
                    @click="setRead(item, !item.read)"
                  />
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    icon="i-lucide-trash-2"
                    :aria-label="t('common.delete')"
                    @click="remove(item)"
                  />
                </div>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import { LANGUAGE_INFO, toAppLanguage } from '#shared/language'
definePageMeta({
  colorMode: 'light',
  layout: 'admin',
  middleware: 'auth',
  ssr: false,
})

type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'done' | 'cancelled'

interface Submission {
  id: string
  blockId: string | null
  data: Record<string, string>
  read: boolean
  createdAt: string
  /** Orders only */
  status?: OrderStatus | null
}

const { t, locale } = useI18n()
const toast = useToast()
const confirm = useConfirm()
const route = useRoute()
const username = computed(() => String(route.params.url || ''))

useSeoMeta({ title: () => `${t('dashboard.inbox.title')} · ${username.value} — Perlink`, robots: 'noindex, nofollow' })

const loading = ref(true)
const submissions = ref<Submission[]>([])
// Newsletter sign-ups live in their own tab; they aren't requests to answer
const requests = computed(() => submissions.value.filter(s => s.data.kind !== 'subscribe'))
const subscribers = computed(() => submissions.value.filter(s => s.data.kind === 'subscribe'))
const unread = computed(() => requests.value.filter(s => !s.read).length)

const filter = ref<'all' | 'unread' | 'orders'>('all')
// Orders still to handle: new, confirmed or on their way
const openOrders = computed(() => requests.value.filter(s => s.data.kind === 'order' && !['done', 'cancelled'].includes(s.status ?? 'new')))
const filters = computed(() => [
  { value: 'all' as const, label: t('dashboard.inbox.all') },
  { value: 'unread' as const, label: t('dashboard.inbox.unread') },
  ...(requests.value.some(s => s.data.kind === 'order')
    ? [{ value: 'orders' as const, label: `${t('dashboard.inbox.openOrders')} (${openOrders.value.length})` }]
    : []),
])
// #guestbook and #subscribers open those tabs (links from Telegram)
type InboxView = 'requests' | 'subscribers' | 'guestbook'
const view = ref<InboxView>(route.hash === '#guestbook' ? 'guestbook' : route.hash === '#subscribers' ? 'subscribers' : 'requests')
const views = computed(() => [
  { value: 'requests' as const, label: t('dashboard.inbox.requestsTab'), icon: 'i-lucide-inbox' },
  // Only once someone has subscribed (or the link asked for it)
  ...(subscribers.value.length || view.value === 'subscribers'
    ? [{ value: 'subscribers' as const, label: `${t('dashboard.inbox.subscribersTab')} (${subscribers.value.length})`, icon: 'i-lucide-mail-plus' }]
    : []),
  { value: 'guestbook' as const, label: t('dashboard.guestbook.tab'), icon: 'i-lucide-book-heart' },
])
function setView(value: InboxView) {
  view.value = value
  history.replaceState(history.state, '', value === 'requests' ? location.pathname : `#${value}`)
}

// ---------- Subscribers: copy or download ----------
const copiedAll = ref(false)
async function copyEmails() {
  try {
    await navigator.clipboard.writeText(subscribers.value.map(s => s.data.email).join('\n'))
    copiedAll.value = true
    setTimeout(() => (copiedAll.value = false), 1800)
  } catch {
    toast.add({ title: t('common.error'), color: 'error' })
  }
}
function exportCsv() {
  const rows = [['email', 'subscribed_at'], ...subscribers.value.map(s => [s.data.email ?? '', `${s.createdAt.replace(' ', 'T')}Z`])]
  downloadCsv(rows, `${username.value}-subscribers.csv`)
}

// Requests and orders (commission requests, bookings…): a column for every
// field any of them has, the usual ones first
const REQUEST_COLUMNS = ['kind', 'name', 'phone', 'email', 'service', 'product', 'quantity', 'total', 'date', 'time', 'checkout', 'guests', 'attending', 'address', 'payment', 'code', 'message']
function exportRequestsCsv() {
  const seen = new Set(requests.value.flatMap(s => Object.keys(s.data)))
  const columns = [...REQUEST_COLUMNS.filter(key => seen.has(key)), ...[...seen].filter(key => !REQUEST_COLUMNS.includes(key)).sort()]
  const rows = [
    ['received_at', ...columns, 'status', 'read'],
    ...requests.value.map(s => [`${s.createdAt.replace(' ', 'T')}Z`, ...columns.map(key => String(s.data[key] ?? '')), s.status ?? '', s.read ? 'yes' : 'no']),
  ]
  downloadCsv(rows, `${username.value}-requests.csv`)
}

function downloadCsv(rows: string[][], filename: string) {
  // UTF-8 with a BOM, so Excel shows accents; dates in UTC like the database
  const escape = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)
  const csv = `\uFEFF${rows.map(row => row.map(escape).join(',')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Invitation replies: who's coming, how many people in all, who isn't
const rsvp = computed(() => {
  const replies = submissions.value.filter(s => s.data.kind === 'rsvp')
  const coming = replies.filter(s => s.data.attending === 'yes')
  return {
    replies: replies.length,
    coming: coming.length,
    people: coming.reduce((sum, s) => sum + Math.max(1, Number(s.data.guests) || 1), 0),
    notComing: replies.length - coming.length,
  }
})
const rsvpStats = computed(() => [
  { label: t('dashboard.inbox.rsvpComing', rsvp.value.coming), value: rsvp.value.coming },
  { label: t('dashboard.inbox.rsvpPeople', rsvp.value.people), value: rsvp.value.people },
  { label: t('dashboard.inbox.rsvpNotComing', rsvp.value.notComing), value: rsvp.value.notComing },
])

const visible = computed(() =>
  filter.value === 'unread' ? requests.value.filter(s => !s.read) : filter.value === 'orders' ? openOrders.value : requests.value,
)

// ---------- Orders: where each one is ----------
const ORDER_STATUSES: OrderStatus[] = ['new', 'confirmed', 'shipped', 'done', 'cancelled']
const statusItems = computed(() => ORDER_STATUSES.map(value => ({ label: t(`dashboard.inbox.status.${value}`), value })))
function statusClass(status?: OrderStatus | null) {
  return {
    new: 'text-sky-700',
    confirmed: 'text-violet-700',
    shipped: 'text-amber-700',
    done: 'text-emerald-700',
    cancelled: 'text-ink-muted line-through',
  }[status ?? 'new']
}
const upgrade = useUpgradePrompt()
async function setStatus(item: Submission, status: OrderStatus) {
  const before = item.status
  item.status = status
  item.read = true
  try {
    await $fetch(`/api/admin/bio/${username.value}/inbox/${item.id}`, { method: 'PATCH', body: { status } })
  } catch (error: any) {
    item.status = before
    if (!upgrade.fromError(error)) toast.add({ title: t('common.error'), color: 'error' })
  }
}

const dateLocale = computed(() => (toAppLanguage(locale.value) === 'en' ? 'en-GB' : LANGUAGE_INFO[toAppLanguage(locale.value)].intl))

// Stored as UTC "YYYY-MM-DD HH:MM:SS"
function formatWhen(value: string) {
  const date = new Date(`${value.replace(' ', 'T')}Z`)
  return date.toLocaleString(dateLocale.value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// A chip for what kind of request this is (orders and replies have their own)
function kindChip(data: Record<string, string>) {
  if (data.kind === 'stay') return { icon: 'i-lucide-bed-double', label: t('dashboard.inbox.kindStay') }
  if (data.kind === 'contact') return { icon: 'i-lucide-message-circle', label: t('dashboard.inbox.kindContact') }
  if (data.kind === 'booking' || (!data.kind && (data.date || data.time))) return { icon: 'i-lucide-calendar-check', label: t('dashboard.inbox.kindBooking') }
  return null
}

function nights(data: Record<string, string>) {
  const day = (d: string) => Date.parse(`${d}T00:00:00Z`)
  return Math.max(0, Math.round((day(data.checkout!) - day(data.date!)) / 86_400_000))
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(dateLocale.value, { weekday: 'short', day: 'numeric', month: 'short' })
}

async function load() {
  try {
    const response = await $fetch<{ submissions: Submission[] }>(`/api/admin/bio/${username.value}/inbox`)
    submissions.value = response.submissions
  } catch {
    toast.add({ title: t('dashboard.inbox.loadFailed'), color: 'error' })
  } finally {
    loading.value = false
  }
}

async function setRead(item: Submission, read: boolean) {
  item.read = read
  try {
    await $fetch(`/api/admin/bio/${username.value}/inbox/${item.id}`, { method: 'PATCH', body: { read } })
  } catch {
    item.read = !read
  }
}

async function remove(item: Submission) {
  const ok = await confirm({ title: t('dashboard.inbox.deleteTitle'), description: t('dashboard.inbox.deleteText'), confirmLabel: t('common.delete') })
  if (!ok) return
  try {
    await $fetch(`/api/admin/bio/${username.value}/inbox/${item.id}`, { method: 'DELETE' })
    submissions.value = submissions.value.filter(s => s.id !== item.id)
  } catch {
    toast.add({ title: t('common.error'), color: 'error' })
  }
}

onMounted(load)
</script>
