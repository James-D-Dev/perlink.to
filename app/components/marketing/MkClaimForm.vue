<template>
  <form class="w-full max-w-md" @submit.prevent="claim">
    <div
      class="flex h-12 items-center rounded-full bg-paper pl-5 pr-1.5 ring-1 ring-line transition-shadow focus-within:ring-ink/40"
      :class="dark && 'bg-paper/95'"
    >
      <span class="shrink-0 text-[15px] text-ink-muted">perlink.to/</span>
      <input
        v-model="name"
        type="text"
        inputmode="url"
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
        maxlength="40"
        :placeholder="placeholder"
        :aria-label="copy.claim.aria"
        class="min-w-0 flex-1 bg-transparent px-0.5 text-[15px] text-ink placeholder:text-ink-muted/80 focus:outline-none"
      >
      <MarketingMkButton type="submit" size="sm" class="h-9 px-4">{{ copy.claim.button }}</MarketingMkButton>
    </div>
    <p v-if="error" class="mt-2 pl-5 text-xs text-red-600">{{ error }}</p>
  </form>
</template>

<script setup lang="ts">
import { HOME_CLAIM_EVENT, HOME_VERSION, type HomeClaimPlace } from '#shared/analytics'

// "perlink.to/yourname" claim box. Signed-in users go straight to setup;
// others sign in first and continue there.
const props = withDefaults(defineProps<{
  dark?: boolean
  /** The page's topic, for example addresses that fit it (useTypingPlaceholder) */
  topic?: string
  /** A template to start from, chosen in the create flow (use case pages) */
  template?: string
  /** On the home page: which of its claim boxes this is (the home_claim event) */
  place?: HomeClaimPlace
}>(), { dark: false, topic: undefined, template: undefined, place: undefined })

const { loggedIn } = useUserSession()
const { copy, lang } = useMarketingLang()
const name = ref('')
// Types out example names, brands and shops while the box is empty
const placeholder = useTypingPlaceholder(lang, () => !!name.value, () => props.topic)
const error = ref('')

function claim() {
  const slug = name.value.trim().toLowerCase()
  const valid = /^[a-z0-9][a-z0-9_-]{1,38}$/.test(slug)
  // Every tap counts, an empty box too: the tap rate, then how many get through
  if (props.place) {
    useAnalytics().track(HOME_CLAIM_EVENT, { place: props.place, result: !slug ? 'empty' : valid ? 'ok' : 'invalid', lang: lang.value, home: HOME_VERSION })
  }
  if (!slug) {
    error.value = copy.value.claim.empty
    return
  }
  if (!valid) {
    error.value = copy.value.claim.invalid
    return
  }
  error.value = ''
  const target = `/dashboard?input=${encodeURIComponent(slug)}${props.template ? `&template=${encodeURIComponent(props.template)}` : ''}`
  navigateTo(loggedIn.value ? target : `/login?redirect=${encodeURIComponent(target)}`)
}
</script>
