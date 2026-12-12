<template>
  <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
    <!-- Not <button>: the live preview inside contains buttons of its own -->
    <div
      v-for="template in PAGE_TEMPLATES"
      :key="template.id"
      role="button"
      tabindex="0"
      class="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.04] dark:backdrop-blur-xl text-left transition hover:-translate-y-0.5 hover:border-gray-400 hover:shadow-md"
      @click="emit('select', template.id)"
      @keydown.enter.prevent="emit('select', template.id)"
      @keydown.space.prevent="emit('select', template.id)"
    >
      <div class="relative h-40 border-b border-gray-200 dark:border-white/10">
        <SiteTemplateThumbnail lazy :template="template" :scale="0.36" />
        <SiteTemplatePreviewButton :template-id="template.id" />
        <SiteTemplatePackBadge :template-id="template.id" compact />
      </div>
      <div class="space-y-1 p-3">
        <p class="text-sm font-semibold text-gray-900 dark:text-white">{{ t(`dashboard.templates.${template.id}.name`) }}</p>
        <p class="text-xs leading-snug text-gray-500 dark:text-neutral-400">{{ t(`dashboard.templates.${template.id}.description`) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PAGE_TEMPLATES } from '~/data/pageTemplates'

const emit = defineEmits<{ select: [templateId: string] }>()
const { t } = useI18n()
</script>
