<template>
  <MarketingMkCompareTopic :topic="topic" />
</template>

<script setup lang="ts">
import { findCompareTopic } from '~/data/compare'

// A comparison page (data/compare) at /vi/perlink-va-linktree
definePageMeta({ layout: 'default', colorMode: 'light' })
const topic = findCompareTopic('/vi/perlink-va-linktree')!
</script>
