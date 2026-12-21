<template>
  <UDashboardPanel id="superadmin-moderation">
    <template #header>
      <UDashboardNavbar title="Content scan">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <UButton variant="ghost" color="neutral" icon="i-lucide-refresh-cw" :loading="pending" @click="refresh()" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-5xl space-y-4 py-2 sm:py-4">
        <!-- The weekly run -->
        <UCard :ui="superadminPanelUi">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="space-y-1">
              <p class="font-medium">Weekly scan</p>
              <p class="text-sm text-muted">
                <template v-if="!data?.scan">Not run yet. It starts on the next hourly job.</template>
                <template v-else-if="data.scan.done">Last full scan started {{ formatDate(data.scan.startedAt) }}. Next one about {{ formatDate(nextScan) }}.</template>
                <template v-else>Running, started {{ formatDate(data.scan.startedAt) }}: 200 sites an hour.</template>
              </p>
              <p class="text-xs text-muted">
                Live sites and published blog posts. A match emails the owner, who has 2 days to fix it before it is hidden.
              </p>
            </div>
            <UButton icon="i-lucide-scan-search" label="Scan now" :loading="scanning" @click="scanNow" />
          </div>
        </UCard>

        <!-- Rules -->
        <div class="grid gap-4 md:grid-cols-2">
          <UCard v-for="kind in KINDS" :key="kind.key" :ui="superadminPanelUi">
            <template #header>
              <div class="flex items-center justify-between gap-2">
                <p class="font-medium">{{ kind.title }}</p>
                <span class="text-xs text-muted">{{ rules[kind.key].length }}</span>
              </div>
              <p class="mt-1 text-xs text-muted">{{ kind.hint }}</p>
            </template>

            <form class="flex gap-2" @submit.prevent="add(kind.key)">
              <UInput v-model="input[kind.key]" :placeholder="kind.placeholder" class="flex-1" />
              <UButton type="submit" icon="i-lucide-plus" color="neutral" variant="outline" :disabled="!input[kind.key].trim()" />
            </form>

            <div class="mt-3 flex flex-wrap gap-1.5">
              <UBadge
                v-for="item in builtIn[kind.key]"
                :key="`b:${item}`"
                color="neutral"
                variant="soft"
                icon="i-lucide-lock"
                :label="item"
                title="Built in: change it in server/utils/contentScan.ts"
              />
              <UBadge v-for="item in custom[kind.key]" :key="`c:${item}`" color="error" variant="subtle" class="gap-1 pe-1">
                {{ item }}
                <button type="button" class="rounded p-0.5 hover:bg-error/15" :aria-label="`Remove ${item}`" @click="remove(kind.key, item)">
                  <UIcon name="i-lucide-x" class="size-3" />
                </button>
              </UBadge>
            </div>
          </UCard>
        </div>

        <div class="flex items-center justify-end gap-3">
          <span v-if="dirty" class="text-xs text-warning">Unsaved changes</span>
          <UButton color="neutral" variant="ghost" label="Undo" :disabled="!dirty" @click="reset" />
          <UButton icon="i-lucide-save" label="Save rules" :disabled="!dirty" :loading="saving" @click="save" />
        </div>

        <!-- Linked sites -->
        <UCard :ui="superadminPanelUi">
          <template #header>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="font-medium">Linked sites</p>
                <p class="mt-1 text-xs text-muted">
                  Each outside site that pages link to is read once: Cloudflare’s category, the words on the page, and Claude when those are unclear.
                  Blocking a site adds it to Blocked domains.
                </p>
              </div>
              <div class="flex items-center gap-2">
                <USelect v-model="domainFilter" :items="domainOptions" class="w-40" />
                <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-radar" label="Check now" :loading="checking" @click="checkNow" />
              </div>
            </div>
          </template>

          <p v-if="!linked?.domains.length" class="py-8 text-center text-sm text-muted">
            {{ domainFilter === 'suspect' ? 'Nothing waiting for a decision.' : 'No sites here.' }}
          </p>
          <ul v-else class="divide-y divide-default">
            <li v-for="d in linked.domains" :key="d.domain" class="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <UBadge :color="DOMAIN_STATUS[d.status]?.color ?? 'neutral'" variant="soft" :label="DOMAIN_STATUS[d.status]?.label ?? d.status" />
                  <a :href="d.sample_url || `https://${d.domain}`" target="_blank" rel="noopener noreferrer nofollow" class="truncate font-medium hover:underline">{{ d.domain }}</a>
                  <NuxtLink v-if="d.sample_site" :to="`/${d.sample_site}`" target="_blank" class="text-xs text-muted hover:underline">on perlink.to/{{ d.sample_site }}</NuxtLink>
                </div>
                <div v-if="d.categories.length || d.signals.length" class="flex flex-wrap gap-1">
                  <UBadge v-for="c in d.categories" :key="`c:${c}`" color="warning" variant="subtle" size="sm" :label="c" />
                  <UBadge v-for="w in d.signals" :key="`w:${w}`" color="neutral" variant="outline" size="sm" :label="w" />
                </div>
                <p v-if="d.verdict" class="text-xs" :class="d.verdict.violates ? 'text-error' : 'text-muted'">
                  Claude: {{ d.verdict.reason }}
                </p>
                <p class="text-xs text-muted">
                  Seen {{ formatDate(d.created_at) }}<template v-if="d.checked_at"> · Checked {{ formatDate(d.checked_at) }}</template><template v-if="d.decided_at"> · Decided {{ formatDate(d.decided_at) }}</template>
                </p>
              </div>
              <div class="flex gap-1.5">
                <UButton v-if="d.status !== 'blocked'" size="sm" color="error" variant="soft" icon="i-lucide-ban" label="Block" :loading="deciding === d.domain" @click="decide(d.domain, 'block')" />
                <UButton v-if="d.status !== 'allowed' && d.status !== 'blocked'" size="sm" color="neutral" variant="ghost" icon="i-lucide-check" label="Allow" :loading="deciding === d.domain" @click="decide(d.domain, 'allow')" />
              </div>
            </li>
          </ul>
        </UCard>

        <!-- Flags -->
        <UCard :ui="superadminPanelUi">
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <p class="font-medium">Flags</p>
              <USelect v-model="statusFilter" :items="statusOptions" class="w-36" />
            </div>
          </template>

          <p v-if="!flags.length" class="py-8 text-center text-sm text-muted">No flags.</p>
          <ul v-else class="divide-y divide-default">
            <li v-for="flag in flags" :key="flag.id" class="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <UBadge :color="STATUS[flag.status]?.color ?? 'neutral'" variant="soft" :label="STATUS[flag.status]?.label ?? flag.status" />
                  <a :href="itemUrl(flag)" target="_blank" class="truncate font-medium hover:underline">
                    {{ flag.post_id ? `“${flag.post_title ?? 'Post'}”` : `perlink.to/${flag.username}` }}
                  </a>
                  <span v-if="flag.post_id" class="text-xs text-muted">on perlink.to/{{ flag.username }}</span>
                </div>
                <div class="flex flex-wrap gap-1">
                  <UBadge v-for="m in flag.matches" :key="m" color="neutral" variant="outline" size="sm" :label="m" />
                </div>
                <p class="text-xs text-muted">
                  Found {{ formatDate(flag.created_at) }} · Owner {{ flag.owner_email ?? '—' }}
                  <template v-if="flag.status === 'open'"> · Hidden {{ formatDate(flag.deadline_at) }} unless fixed</template>
                  <template v-else-if="flag.hidden_at"> · Hidden {{ formatDate(flag.hidden_at) }}</template>
                  <template v-else-if="flag.resolved_at"> · Closed {{ formatDate(flag.resolved_at) }}</template>
                </p>
              </div>
              <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-flag" label="Report" to="/superadmin/reports" />
            </li>
          </ul>
        </UCard>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import { superadminPanelUi } from '~/utils/superadmin'

definePageMeta({
  layout: 'superadmin',
  middleware: 'superadmin',
})
useSeoMeta({ title: 'Content scan — Superadmin', robots: 'noindex' })

type Kind = 'domains' | 'keywords'
interface Rules { domains: string[]; keywords: string[] }
interface Flag {
  id: string
  status: 'open' | 'resolved' | 'hidden' | 'dismissed' | 'restored'
  matches: string[]
  post_id: string | null
  post_title: string | null
  post_slug: string | null
  username: string
  owner_email: string | null
  deadline_at: string
  hidden_at: string | null
  resolved_at: string | null
  created_at: string
}

const KINDS: { key: Kind; title: string; hint: string; placeholder: string }[] = [
  { key: 'domains', title: 'Blocked domains', hint: 'Any link to the domain or its subdomains. Named in the owner’s email.', placeholder: 'example.com' },
  { key: 'keywords', title: 'Blocked phrases', hint: 'Matched anywhere in the text, any case. Not named in the email.', placeholder: 'a phrase' },
]

const STATUS: Record<string, { label: string; color: 'error' | 'warning' | 'success' | 'neutral' | 'info' }> = {
  open: { label: 'Waiting', color: 'warning' },
  hidden: { label: 'Hidden', color: 'error' },
  resolved: { label: 'Fixed', color: 'success' },
  dismissed: { label: 'Dismissed', color: 'neutral' },
  restored: { label: 'Restored', color: 'info' },
}

const toast = useToast()
const { data, pending, refresh } = await useFetch<{ rules: Rules; defaults: Rules; scan: { startedAt: string; done: boolean } | null; flags: Flag[] }>('/api/superadmin/moderation')

const norm = (s: string) => s.trim().toLowerCase()
const builtIn = computed<Rules>(() => ({
  domains: data.value?.defaults.domains ?? [],
  keywords: (data.value?.defaults.keywords ?? []).map(norm),
}))
const savedCustom = computed<Rules>(() => ({
  domains: (data.value?.rules.domains ?? []).filter(d => !builtIn.value.domains.includes(d)),
  keywords: (data.value?.rules.keywords ?? []).filter(k => !builtIn.value.keywords.includes(k)),
}))

const custom = reactive<Rules>({ domains: [], keywords: [] })
const reset = () => {
  custom.domains = [...savedCustom.value.domains]
  custom.keywords = [...savedCustom.value.keywords]
}
watch(savedCustom, reset, { immediate: true })

const rules = computed<Rules>(() => ({
  domains: [...builtIn.value.domains, ...custom.domains],
  keywords: [...builtIn.value.keywords, ...custom.keywords],
}))
const dirty = computed(() => JSON.stringify(custom) !== JSON.stringify(savedCustom.value))

const input = reactive<Record<Kind, string>>({ domains: '', keywords: '' })

/** "https://www.Example.com/path" → "example.com" */
const toDomain = (s: string) => norm(s).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '')

function add(kind: Kind) {
  const value = kind === 'domains' ? toDomain(input[kind]) : norm(input[kind])
  if (!value) return
  if (kind === 'domains' && !/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(value)) {
    toast.add({ title: 'That doesn’t look like a domain', color: 'warning' })
    return
  }
  if (rules.value[kind].includes(value)) {
    toast.add({ title: 'Already in the list', color: 'neutral' })
  } else {
    custom[kind].push(value)
  }
  input[kind] = ''
}

const remove = (kind: Kind, item: string) => { custom[kind] = custom[kind].filter(x => x !== item) }

const saving = ref(false)
async function save() {
  saving.value = true
  try {
    await $fetch('/api/superadmin/moderation/rules', { method: 'PUT', body: { domains: custom.domains, keywords: custom.keywords } })
    await refresh()
    toast.add({ title: 'Rules saved', description: 'They apply from the next scan. Use “Scan now” to check every site today.', color: 'success' })
  } catch (error: any) {
    toast.add({ title: 'Couldn’t save', description: error?.data?.statusMessage, color: 'error' })
  } finally {
    saving.value = false
  }
}

const scanning = ref(false)
async function scanNow() {
  if (dirty.value) await save()
  scanning.value = true
  try {
    const { result } = await $fetch<{ result: { sites: number; flagged: number; resolved: number; hidden: number } }>('/api/superadmin/moderation/scan', { method: 'POST' })
    toast.add({
      title: `Scanned ${result.sites} sites, ${result.flagged} new flags`,
      description: result.sites >= 200 ? 'The rest continue in the hourly job, 200 sites an hour.' : undefined,
      color: result.flagged ? 'warning' : 'success',
    })
    await refresh()
  } catch (error: any) {
    toast.add({ title: 'Scan failed', description: error?.data?.statusMessage, color: 'error' })
  } finally {
    scanning.value = false
  }
}

interface LinkedDomain {
  domain: string
  status: 'pending' | 'clean' | 'suspect' | 'blocked' | 'allowed' | 'unreachable'
  sample_url: string | null
  sample_site: string | null
  categories: string[]
  signals: string[]
  score: number
  verdict: { violates: boolean; category: string; reason: string } | null
  checked_at: string | null
  decided_at: string | null
  created_at: string
}
const DOMAIN_STATUS: Record<string, { label: string; color: 'error' | 'warning' | 'success' | 'neutral' | 'info' }> = {
  suspect: { label: 'Suspect', color: 'warning' },
  blocked: { label: 'Blocked', color: 'error' },
  allowed: { label: 'Allowed', color: 'success' },
  clean: { label: 'Clean', color: 'success' },
  pending: { label: 'Waiting', color: 'info' },
  unreachable: { label: 'Unreachable', color: 'neutral' },
}
const domainFilter = ref<'suspect' | LinkedDomain['status'] | 'all'>('suspect')
const { data: linked, refresh: refreshLinked } = await useFetch<{ counts: Record<string, number>; domains: LinkedDomain[] }>('/api/superadmin/moderation/domains', { query: { status: domainFilter } })
const domainOptions = computed(() => (['suspect', 'pending', 'blocked', 'allowed', 'clean', 'unreachable', 'all'] as const).map(value => ({
  value,
  label: `${value === 'all' ? 'All' : DOMAIN_STATUS[value]!.label}${value === 'all' ? '' : ` (${linked.value?.counts[value] ?? 0})`}`,
})))

const deciding = ref('')
async function decide(domain: string, action: 'block' | 'allow') {
  deciding.value = domain
  try {
    await $fetch('/api/superadmin/moderation/domains/decide', { method: 'POST', body: { domain, action } })
    toast.add({ title: action === 'block' ? `${domain} blocked` : `${domain} allowed`, description: action === 'block' ? 'Pages linking to it can’t be published, and the next scan flags live ones. Use “Scan now” to check today.' : undefined, color: action === 'block' ? 'warning' : 'success' })
    await Promise.all([refreshLinked(), refresh()])
  } catch (error: any) {
    toast.add({ title: 'Couldn’t save', description: error?.data?.statusMessage, color: 'error' })
  } finally {
    deciding.value = ''
  }
}

const checking = ref(false)
async function checkNow() {
  checking.value = true
  try {
    const { result } = await $fetch<{ result: { checked: number; suspect: number } }>('/api/superadmin/moderation/domains/check', { method: 'POST' })
    toast.add({ title: result.checked ? `Checked ${result.checked} sites, ${result.suspect} suspect` : 'Nothing waiting to be checked', color: result.suspect ? 'warning' : 'success' })
    await refreshLinked()
  } catch (error: any) {
    toast.add({ title: 'Check failed', description: error?.data?.statusMessage, color: 'error' })
  } finally {
    checking.value = false
  }
}

const statusFilter = ref<'all' | Flag['status']>('all')
const statusOptions = [
  { label: 'All', value: 'all' },
  { label: 'Waiting', value: 'open' },
  { label: 'Hidden', value: 'hidden' },
  { label: 'Fixed', value: 'resolved' },
  { label: 'Dismissed', value: 'dismissed' },
  { label: 'Restored', value: 'restored' },
]
const flags = computed(() => (data.value?.flags ?? []).filter(f => statusFilter.value === 'all' || f.status === statusFilter.value))

const nextScan = computed(() => data.value?.scan ? new Date(Date.parse(data.value.scan.startedAt) + 7 * 86_400_000).toISOString() : '')
const itemUrl = (flag: Flag) => (flag.post_id && flag.post_slug ? `/${flag.username}/blog/${flag.post_slug}` : `/${flag.username}`)

/** SQL "YYYY-MM-DD HH:MM:SS" (UTC) or ISO */
const formatDate = (value: string) => new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`).toLocaleString()
</script>
