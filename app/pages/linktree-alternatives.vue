<template>
  <MarketingMkCompareTopic :topic="topic" />
</template>

<script setup lang="ts">
import { findCompareTopic } from '~/data/compare'

// A comparison page (data/compare) at /linktree-alternatives
definePageMeta({ layout: 'default', colorMode: 'light' })
const topic = findCompareTopic('/linktree-alternatives')!
</script>
