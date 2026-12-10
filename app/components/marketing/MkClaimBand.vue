<template>
  <!-- A claim box between sections of the home page, after the parts that
       make people want one (Linktree puts "Get started" after each) -->
  <MarketingMkSection :padded="false">
    <div v-reveal class="flex flex-col gap-5 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between md:py-12">
      <div>
        <p class="text-lg font-medium text-ink">{{ title }}</p>
        <p class="mt-1 text-sm text-ink-muted">{{ text }}</p>
      </div>
      <MarketingMkClaimForm :place="place" />
    </div>
  </MarketingMkSection>
</template>

<script setup lang="ts">
import type { HomeClaimPlace } from '#shared/analytics'

defineProps<{ title: string; text: string; place: HomeClaimPlace }>()
</script>
