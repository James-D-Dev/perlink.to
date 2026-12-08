<template>
  <!-- Once, after the account's first site goes live (see useFirstPublish):
       "You're live!" where nothing else celebrates it, or after the share
       sheet only what's next. On the free plan it shows what people usually
       add next, with the free trial; nothing here blocks anything. Never the
       Perlink badge while every plan shows it (BRANDING_FOR_ALL). -->
  <AppSheet :open="!!username" :ui="{ content: 'max-w-md' }" @update:open="(value: boolean) => { if (!value) close() }">
    <template #content>
      <div v-if="username" class="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain sm:max-h-[min(88dvh,780px)]">
        <!-- Right after the share sheet: the link was just there, so only a heading -->
        <div v-if="afterShare" class="px-6 pt-8 text-center">
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-pink-500 text-white shadow-lg">
            <UIcon name="i-lucide-sparkles" class="size-7" />
          </div>
          <h2 class="mt-4 text-xl font-bold tracking-tight text-ink">{{ t('dashboard.published.nextHeading') }}</h2>
          <p class="mt-1.5 text-sm text-ink-muted">{{ t('dashboard.published.nextText') }}</p>
        </div>

        <div v-else class="px-6 pb-6 pt-8 text-center">
          <div class="mx-auto flex size-16 items-center justify-center rounded-[22px] bg-gradient-to-br from-emerald-300 via-teal-400 to-sky-500 text-white shadow-[0_14px_36px_-10px_rgb(20_184_166/0.6)]">
            <UIcon name="i-lucide-party-popper" class="size-8" />
          </div>
          <h2 class="mt-4 text-2xl font-bold tracking-tight text-ink">{{ t('dashboard.published.title') }}</h2>
          <p class="mt-1.5 text-sm text-ink-muted">{{ t('dashboard.published.text') }}</p>

          <!-- The link, to copy or open -->
          <div class="mt-4 flex items-center gap-2 rounded-2xl bg-sand/60 p-1.5 pl-4 ring-1 ring-line">
            <span class="min-w-0 flex-1 truncate text-left text-sm font-medium text-ink">perlink.to/{{ username }}</span>
            <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-external-link" :to="`/${username}`" target="_blank" :aria-label="t('dashboard.published.open')" />
            <UButton size="sm" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" :label="copied ? t('dashboard.published.copied') : t('dashboard.published.copy')" @click="copy" />
          </div>
        </div>

        <!-- Free plan: what people add next -->
        <div v-if="showNext" class="bg-paper px-6 pb-6 pt-5" :class="!afterShare && 'border-t border-line'">
          <p v-if="!afterShare" class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ t('dashboard.published.nextTitle') }}</p>
          <ul class="mt-3 space-y-3 text-left">
            <li v-for="item in nextItems" :key="item.key" class="flex items-start gap-3">
              <span class="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-pink-100 text-amber-700">
                <UIcon :name="item.icon" class="size-4" />
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-medium text-ink">{{ t(`dashboard.published.items.${item.key}.title`) }}</span>
                <span class="block text-xs text-ink-muted">{{ t(`dashboard.published.items.${item.key}.text`) }}</span>
              </span>
            </li>
          </ul>

          <div class="mt-5 flex flex-col gap-2">
            <template v-if="info?.canTrial">
              <UButton block size="lg" icon="i-lucide-sparkles" :loading="trialStarting" :label="t('dashboard.billing.prompt.trial')" @click="startTrial('first_publish')" />
              <p class="text-center text-xs text-ink-muted">{{ t('dashboard.billing.prompt.trialNote') }}</p>
            </template>
            <UButton v-else block size="lg" icon="i-lucide-crown" :label="t('dashboard.billing.prompt.seePlans')" @click="seePlans" />
            <UButton block color="neutral" variant="ghost" :label="t('dashboard.published.later')" @click="close" />
          </div>
        </div>

        <div v-else class="px-6 pb-6">
          <UButton block size="lg" :label="t('dashboard.published.done')" @click="close" />
        </div>
      </div>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import { BRANDING_FOR_ALL, CUSTOM_DOMAINS_LIVE } from '#shared/plans'

const { t } = useI18n()
const { username, afterShare, close } = useFirstPublish()
const { info } = useBilling()
const { starting: trialStarting, start: startTrial } = useTrialCheckout()

const showNext = computed(() => info.value?.plan === 'free')

// What Plus adds, most wanted first; the badge only once a plan can remove it
const nextItems = computed(() => [
  ...(CUSTOM_DOMAINS_LIVE ? [{ key: 'domain', icon: 'i-lucide-globe' }] : []),
  ...(BRANDING_FOR_ALL ? [] : [{ key: 'badge', icon: 'i-lucide-badge-check' }]),
  { key: 'sites', icon: 'i-lucide-layers' },
  { key: 'themes', icon: 'i-lucide-crown' },
  { key: 'protect', icon: 'i-lucide-lock' },
  { key: 'analytics', icon: 'i-lucide-chart-column' },
])

const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(`https://perlink.to/${username.value}`)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {}
}

function seePlans() {
  close()
  navigateTo({ path: '/dashboard/upgrade', query: { plan: 'plus' } })
}
</script>
