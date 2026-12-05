<template>
  <MarketingMkCompareTopic :topic="topic" />
</template>

<script setup lang="ts">
import { findCompareTopic } from '~/data/compare'

// A comparison page (data/compare) at /perlink-vs-linktree
definePageMeta({ layout: 'default', colorMode: 'light' })
const topic = findCompareTopic('/perlink-vs-linktree')!
</script>
