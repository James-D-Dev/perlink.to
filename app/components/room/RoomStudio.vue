<template>
  <!-- While a video records, every control above the scene is hidden -->
  <div class="fixed inset-0 select-none overflow-hidden bg-slate-900 [touch-action:pan-x_pan-y] max-sm:[&_input]:text-base max-sm:[&_textarea]:text-base" :class="tourOpen && '[&>*:not(:first-child)]:invisible'">
    <!-- Scene -->
    <div class="absolute inset-0">
      <RoomCanvas
        ref="canvasRef"
        :room="room"
        editable
        :selected-id="selectedId"
        :force-mode="previewMode"
        :products="products"
        :shop-accent="shopAccent"
        @select="onCanvasSelect"
        @object-change="onObjectChange"
        @stats="stats = $event"
      />
    </div>

    <!-- Top bar -->
    <div class="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
      <div class="pointer-events-auto flex gap-1 rounded-2xl bg-default/70 p-1 shadow-lg ring-1 ring-white/10 backdrop-blur-xl">
        <UTooltip :text="t('room.toolbar.back')" :content="{ side: 'right' }">
          <UButton icon="i-lucide-arrow-left" color="neutral" variant="ghost" :aria-label="t('room.toolbar.back')" @click="emit('back')" />
        </UTooltip>
        <UTooltip :text="t('room.coach.replay')" :content="{ side: 'right' }">
          <UButton icon="i-lucide-circle-help" color="neutral" variant="ghost" :aria-label="t('room.coach.replay')" @click="coachOpen = true" />
        </UTooltip>
      </div>

      <div class="pointer-events-auto flex items-center gap-1 rounded-2xl bg-default/70 ring-1 ring-white/10 p-1 shadow-lg backdrop-blur-xl">
        <UTooltip :text="t('room.toolbar.undo')">
          <UButton icon="i-lucide-undo-2" color="neutral" variant="ghost" :disabled="!canUndo" @click="undo" />
        </UTooltip>
        <UTooltip :text="t('room.toolbar.redo')">
          <UButton icon="i-lucide-redo-2" color="neutral" variant="ghost" :disabled="!canRedo" @click="redo" />
        </UTooltip>
        <UTooltip :text="previewLabel">
          <UButton :icon="previewMode === 'day' ? 'i-lucide-sun' : 'i-lucide-moon'" color="neutral" variant="ghost" :aria-label="previewLabel" @click="toggleDayNight" />
        </UTooltip>
        <UTooltip :text="room.guestbook !== false ? t('room.guestbook.on') : t('room.guestbook.off')">
          <UButton
            icon="i-lucide-book-heart"
            color="neutral"
            :variant="room.guestbook !== false ? 'soft' : 'ghost'"
            :class="room.guestbook === false && 'opacity-60'"
            :aria-label="t('room.guestbook.label')"
            :aria-pressed="room.guestbook !== false"
            @click="room = { ...room, guestbook: room.guestbook === false }"
          />
        </UTooltip>
        <UTooltip :text="dirty ? t('room.toolbar.unsaved') : t('room.toolbar.allSaved')">
          <UButton icon="i-lucide-save" :loading="saving" color="neutral" variant="soft" class="relative" @click="emit('save')">
            <span class="hidden sm:inline">{{ t('common.save') }}</span>
            <span v-if="dirty" class="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-amber-500 ring-2 ring-default" />
          </UButton>
        </UTooltip>
        <UButton data-tour="publish" icon="i-lucide-globe" :loading="publishing" @click="emit('publish')">
          <span class="hidden sm:inline">{{ t('common.publish') }}</span>
        </UButton>
      </div>
    </div>

    <!-- Objects panel: a button that unfolds into the object list; picking an object shows its details -->
    <div data-tour="objects" class="absolute left-2 top-16 z-10 sm:left-3">
      <Transition
        mode="out-in"
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="scale-90 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="scale-90 opacity-0"
      >
        <button
          v-if="!panelOpen"
          type="button"
          class="flex origin-top-left items-center gap-1.5 rounded-2xl bg-default/70 px-3 py-2 text-sm font-semibold tabular-nums text-highlighted shadow-lg ring-1 ring-white/10 backdrop-blur-xl transition hover:bg-elevated"
          :aria-label="t('room.panel.showObjects', { n: room.objects.length })"
          :title="t('room.panel.objects')"
          @click="openPanel('list')"
        >
          <UIcon name="i-lucide-layers" class="size-4" />
          {{ room.objects.length }}
        </button>
        <div
          v-else
          class="flex max-h-[min(60vh,34rem)] w-[min(20rem,calc(100vw-5rem))] origin-top-left flex-col overflow-hidden rounded-2xl bg-default/80 shadow-xl ring-1 ring-white/10 backdrop-blur-xl"
        >
          <Transition
            mode="out-in"
            enter-active-class="transition duration-150 ease-out"
            :enter-from-class="panelView === 'detail' ? 'translate-x-4 opacity-0' : '-translate-x-4 opacity-0'"
            leave-active-class="transition duration-100 ease-in"
            leave-to-class="opacity-0"
          >
            <div v-if="panelView === 'detail' && selectedObject && selectedItem" key="detail" class="flex min-h-0 flex-1 flex-col">
              <div class="flex items-center gap-2 border-b border-white/[0.08] py-2.5 pl-1.5 pr-3">
                <UButton icon="i-lucide-chevron-left" size="xs" color="neutral" variant="ghost" :aria-label="t('room.panel.backToObjects')" @click="panelView = 'list'" />
                <div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-elevated">
                  <img v-if="thumbnails[selectedItem.type]" :src="thumbnails[selectedItem.type]" :alt="objectName(selectedItem)" class="size-8 object-contain">
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-highlighted">{{ objectName(selectedItem) }}</p>
                  <p class="truncate text-xs text-muted">
                    {{ selectedItem.wallMounted ? t('room.detail.dragWall') : t('room.detail.dragFloor') }}
                  </p>
                </div>
                <UButton icon="i-lucide-x" size="xs" color="neutral" variant="ghost" :aria-label="t('room.panel.closeObjects')" @click="panelOpen = false" />
              </div>

              <div class="flex-1 space-y-4 overflow-y-auto p-3">
                <div v-if="!selectedItem.wallMounted" class="flex items-center justify-between gap-2">
                  <span class="text-xs font-medium text-muted">{{ t('room.detail.rotate') }}</span>
                  <div class="flex items-center rounded-lg bg-elevated">
                    <UButton size="sm" icon="i-lucide-rotate-ccw" color="neutral" variant="ghost" :aria-label="t('room.detail.rotateLeft')" @click="rotateBy(-45)" />
                    <span class="w-10 text-center text-xs tabular-nums text-default">{{ selectedObject.rotation }}°</span>
                    <UButton size="sm" icon="i-lucide-rotate-cw" color="neutral" variant="ghost" :aria-label="t('room.detail.rotateRight')" @click="rotateBy(45)" />
                  </div>
                </div>
                <div v-else class="flex items-center justify-between gap-2">
                  <span class="text-xs font-medium text-muted">{{ t('room.detail.wall') }}</span>
                  <USelect
                    size="sm"
                    :model-value="selectedObject.wall || 'back'"
                    :items="wallOptions"
                    class="w-32"
                    @update:model-value="moveToWall($event as WallSide)"
                  />
                </div>

                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-medium text-muted">{{ t('room.detail.size') }}</span>
                  <div class="flex items-center rounded-lg bg-elevated">
                    <UButton size="sm" icon="i-lucide-minus" color="neutral" variant="ghost" :aria-label="t('room.detail.smaller')" @click="scaleBy(-0.1)" />
                    <span class="w-11 text-center text-xs tabular-nums text-default">{{ Math.round(selectedObject.scale * 100) }}%</span>
                    <UButton size="sm" icon="i-lucide-plus" color="neutral" variant="ghost" :aria-label="t('room.detail.bigger')" @click="scaleBy(0.1)" />
                  </div>
                </div>

                <!-- The owner's character: its look, pose, greeting and a quick place -->
                <div v-if="selectedItem.greets" class="space-y-4">
                  <div class="space-y-2">
                    <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                      <UIcon name="i-lucide-message-circle" class="size-3.5" />
                      {{ t('room.avatar.greeting') }}
                    </span>
                    <UInput
                      :model-value="selectedObject.text ?? ''"
                      size="sm"
                      class="w-full"
                      :maxlength="AVATAR_GREETING_MAX"
                      :placeholder="t('room.avatar.greetingPlaceholder')"
                      @update:model-value="updateSelected({ text: String($event).slice(0, AVATAR_GREETING_MAX) || undefined })"
                    />
                    <p class="text-xs text-muted">{{ t('room.avatar.greetingHint') }}</p>
                  </div>
                  <div class="space-y-2">
                    <span class="text-xs font-medium text-muted">{{ t('room.avatar.hair') }}</span>
                    <div class="flex flex-wrap gap-1.5">
                      <UButton
                        v-for="hair in AVATAR_HAIRS"
                        :key="hair"
                        size="xs"
                        :color="selectedLook.hair === hair ? 'primary' : 'neutral'"
                        :variant="selectedLook.hair === hair ? 'solid' : 'soft'"
                        :label="t(`room.avatar.hairs.${hair}`)"
                        @click="updateLook({ hair })"
                      />
                    </div>
                    <div class="flex flex-wrap gap-2 pt-1">
                      <button
                        v-for="color in AVATAR_HAIR_COLORS"
                        :key="color"
                        type="button"
                        class="size-6 shrink-0 rounded-full border-2 transition hover:scale-110"
                        :class="selectedLook.hairColor === color ? 'border-perlink-blue ring-2 ring-perlink-blue/30' : 'border-white/80 shadow'"
                        :style="{ background: color }"
                        :aria-label="t('room.avatar.hairColor', { color })"
                        @click="updateLook({ hairColor: color })"
                      />
                    </div>
                  </div>
                  <div class="space-y-2">
                    <span class="text-xs font-medium text-muted">{{ t('room.avatar.skin') }}</span>
                    <div class="flex flex-wrap gap-2">
                      <button
                        v-for="color in AVATAR_SKINS"
                        :key="color"
                        type="button"
                        class="size-6 shrink-0 rounded-full border-2 transition hover:scale-110"
                        :class="selectedLook.skin === color ? 'border-perlink-blue ring-2 ring-perlink-blue/30' : 'border-white/80 shadow'"
                        :style="{ background: color }"
                        :aria-label="t('room.avatar.skinTone', { color })"
                        @click="updateLook({ skin: color })"
                      />
                    </div>
                  </div>
                  <div class="space-y-2">
                    <span class="text-xs font-medium text-muted">{{ t('room.avatar.accessory') }}</span>
                    <div class="flex flex-wrap gap-1.5">
                      <UButton
                        v-for="accessory in AVATAR_ACCESSORIES"
                        :key="accessory"
                        size="xs"
                        :color="selectedLook.accessory === accessory ? 'primary' : 'neutral'"
                        :variant="selectedLook.accessory === accessory ? 'solid' : 'soft'"
                        :label="t(`room.avatar.accessories.${accessory}`)"
                        @click="updateLook({ accessory })"
                      />
                    </div>
                  </div>
                  <div class="space-y-2">
                    <span class="text-xs font-medium text-muted">{{ t('room.avatar.pose') }}</span>
                    <div class="grid grid-cols-3 gap-1.5">
                      <UButton
                        v-for="pose in AVATAR_POSES"
                        :key="pose"
                        size="sm"
                        class="justify-center"
                        :icon="POSE_ICONS[pose]"
                        :color="selectedLook.pose === pose ? 'primary' : 'neutral'"
                        :variant="selectedLook.pose === pose ? 'solid' : 'soft'"
                        :label="t(`room.avatar.poses.${pose}`)"
                        @click="updateLook({ pose })"
                      />
                    </div>
                    <p class="text-xs text-muted">{{ t(`room.avatar.poseHints.${selectedLook.pose}`) }}</p>
                    <div v-if="seatSpot || shelfSpot" class="flex gap-1.5">
                      <UButton v-if="seatSpot" size="sm" color="neutral" variant="outline" icon="i-lucide-armchair" class="flex-1 justify-center" :label="t('room.avatar.atDesk')" @click="placeCharacter(seatSpot)" />
                      <UButton v-if="shelfSpot" size="sm" color="neutral" variant="outline" icon="i-lucide-library" class="flex-1 justify-center" :label="t('room.avatar.byShelf')" @click="placeCharacter(shelfSpot)" />
                    </div>
                  </div>
                </div>

                <!-- Product stand: which product it shows -->
                <div v-if="selectedItem.productCard" class="space-y-2">
                  <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <UIcon name="i-lucide-shopping-bag" class="size-3.5" />
                    {{ t('room.shop.product') }}
                  </span>
                  <USelect
                    v-if="products?.length"
                    :model-value="selectedObject.productId"
                    :items="productOptions"
                    :placeholder="t('room.shop.pick')"
                    size="sm"
                    class="w-full"
                    @update:model-value="updateSelected({ productId: String($event) })"
                  />
                  <p class="text-xs text-muted">{{ products?.length ? t('room.shop.hint') : t('room.shop.none') }}</p>
                </div>

                <!-- Cabinet / promo screen: several products, or the shop's first ones -->
                <div v-if="selectedItem.productSlots || selectedItem.productScreen" class="space-y-2">
                  <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <UIcon name="i-lucide-shopping-bag" class="size-3.5" />
                    {{ t('room.shop.products') }}
                  </span>
                  <USelectMenu
                    v-if="products?.length"
                    :model-value="selectedObject.productIds ?? []"
                    :items="productOptions"
                    value-key="value"
                    multiple
                    :placeholder="t('room.shop.productsAuto')"
                    size="sm"
                    class="w-full"
                    @update:model-value="updateSelected({ productIds: ($event as string[]).slice(0, selectedItem.productSlots?.length ?? 8) })"
                  />
                  <p class="text-xs text-muted">{{ products?.length ? t('room.shop.productsHint') : t('room.shop.none') }}</p>
                </div>

                <!-- Its own words: neon sign, banner, promo screen headline -->
                <div v-if="selectedItem.customText" class="space-y-2">
                  <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <UIcon name="i-lucide-type" class="size-3.5" />
                    {{ t('room.shop.text') }}
                  </span>
                  <UInput
                    :model-value="selectedObject.text ?? ''"
                    size="sm"
                    class="w-full"
                    :maxlength="selectedItem.customText.max"
                    :placeholder="selectedItem.customText.default || t('room.shop.text')"
                    @update:model-value="updateSelected({ text: String($event).slice(0, selectedItem.customText!.max) || undefined })"
                  />
                  <p class="text-xs text-muted">{{ t('room.shop.textHint', { max: selectedItem.customText.max }) }}</p>
                </div>

                <div v-if="selectedItem.photo" class="space-y-2">
                  <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <UIcon name="i-lucide-image" class="size-3.5" />
                    {{ t('room.detail.photo') }}
                  </span>
                  <div class="flex items-center gap-3">
                    <div class="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-elevated ring-1 ring-white/10">
                      <img v-if="selectedObject.image" :src="selectedObject.image" :alt="t('room.detail.photo')" class="size-full object-cover">
                      <UIcon v-else name="i-lucide-image-plus" class="size-6 text-dimmed" />
                    </div>
                    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
                      <UButton size="sm" color="neutral" variant="soft" icon="i-lucide-upload" :loading="photoUploading" class="justify-center" @click="photoInput?.click()">
                        {{ selectedObject.image ? t('room.detail.replacePhoto') : t('room.detail.uploadPhoto') }}
                      </UButton>
                      <UButton v-if="selectedObject.image" size="sm" color="neutral" variant="ghost" icon="i-lucide-x" class="justify-center" @click="updateSelected({ image: undefined })">
                        {{ t('room.detail.remove') }}
                      </UButton>
                    </div>
                  </div>
                  <p class="text-xs text-muted">{{ t('room.detail.photoHint') }}</p>
                  <input ref="photoInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onPhotoPicked">
                </div>

                <!-- Model pedestal: upload a .glb, or pick one uploaded before -->
                <div v-if="selectedItem.customModel" class="space-y-2">
                  <span class="flex items-center justify-between gap-2 text-xs font-medium text-muted">
                    <span class="flex items-center gap-1.5">
                      <UIcon name="i-lucide-box" class="size-3.5" />
                      {{ t('room.model.title') }}
                    </span>
                    <span v-if="modelLibrary" class="tabular-nums">{{ t('room.model.count', { used: modelLibrary.used, limit: modelLibrary.limit }) }}</span>
                  </span>
                  <UButton size="sm" color="neutral" variant="soft" icon="i-lucide-upload" :loading="modelUploading" block @click="pickModel">
                    {{ selectedObject.model ? t('room.model.replace') : t('room.model.upload') }}
                  </UButton>
                  <p class="text-xs text-muted">{{ t('room.model.hint') }}</p>
                  <template v-if="modelLibrary">
                    <p class="text-xs font-medium text-muted">{{ t('room.model.library') }}</p>
                    <div v-if="modelLibrary.models.length" class="grid grid-cols-4 gap-1.5">
                      <div v-for="item in modelLibrary.models" :key="item.id" class="group relative">
                        <button
                          type="button"
                          class="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-elevated ring-1 transition"
                          :class="selectedObject.model === item.url ? 'ring-2 ring-perlink-blue' : 'ring-white/10 hover:ring-white/30'"
                          :title="item.name"
                          :aria-label="t('room.model.use', { name: item.name })"
                          :aria-pressed="selectedObject.model === item.url"
                          @click="updateSelected({ model: item.url, modelThumb: item.thumb ?? undefined })"
                        >
                          <img v-if="item.thumb" :src="item.thumb" :alt="item.name" class="size-full object-contain">
                          <UIcon v-else name="i-lucide-box" class="size-5 text-dimmed" />
                        </button>
                        <button
                          type="button"
                          class="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-default text-muted shadow ring-1 ring-white/10 transition hover:text-error focus:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                          :aria-label="t('room.model.delete', { name: item.name })"
                          @click="deleteModel(item)"
                        >
                          <UIcon name="i-lucide-x" class="size-3" />
                        </button>
                      </div>
                    </div>
                    <p v-else class="text-xs text-muted">{{ t('room.model.empty') }}</p>
                  </template>
                  <input ref="modelInput" type="file" accept=".glb,model/gltf-binary" class="hidden" @change="onModelPicked">
                </div>

                <div v-if="!selectedItem.fromModel && !(selectedItem.photo && selectedObject.image)" class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-medium text-muted">{{ selectedItem.greets ? t('room.avatar.shirt') : t('room.detail.color') }}</span>
                    <UTooltip :text="t('room.detail.resetColor')">
                      <UButton size="xs" icon="i-lucide-rotate-ccw" color="neutral" variant="ghost" :aria-label="t('room.detail.resetColorAria')" @click="updateSelected({ color: undefined })" />
                    </UTooltip>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button
                      v-for="color in palette"
                      :key="color"
                      type="button"
                      class="size-7 shrink-0 rounded-full border-2 transition hover:scale-110"
                      :class="(selectedObject.color || selectedItem.defaultColor).toLowerCase() === color ? 'border-perlink-blue ring-2 ring-perlink-blue/30' : 'border-white/80 shadow'"
                      :style="{ background: color }"
                      :aria-label="t('room.detail.colorSwatch', { color })"
                      @click="updateSelected({ color })"
                    />
                    <label class="relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white/80 bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)] shadow" :aria-label="t('room.detail.customColor')">
                      <input type="color" class="absolute inset-0 cursor-pointer opacity-0" :value="selectedObject.color || selectedItem.defaultColor" @input="updateSelected({ color: ($event.target as HTMLInputElement).value })">
                    </label>
                  </div>
                </div>

                <!-- Product stands open their product instead of a link -->
                <div v-if="!selectedItem.productCard && !selectedItem.greets" class="space-y-2">
                  <span class="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <UIcon name="i-lucide-link" class="size-3.5" />
                    {{ t('room.detail.link') }}
                  </span>
                  <p class="text-xs text-muted">{{ t('room.detail.linkHint') }}</p>
                  <UInput :model-value="selectedObject.link?.label || ''" size="sm" :placeholder="t('room.detail.linkLabel')" class="w-full" @update:model-value="updateLink({ label: String($event) })" />
                  <UInput :model-value="selectedObject.link?.url || ''" size="sm" placeholder="https://..." icon="i-lucide-link" class="w-full" @update:model-value="updateLink({ url: String($event) })" />
                </div>
              </div>

              <div class="flex gap-2 border-t border-white/[0.08] p-2">
                <UButton v-if="!selectedItem.greets" icon="i-lucide-copy" color="neutral" variant="soft" size="sm" class="flex-1 justify-center" @click="duplicateSelected">
                  {{ t('room.detail.duplicate') }}
                </UButton>
                <UButton icon="i-lucide-trash-2" color="error" variant="soft" size="sm" class="flex-1 justify-center" @click="removeSelected">
                  {{ t('common.delete') }}
                </UButton>
              </div>
            </div>
            <div v-else key="list" class="flex min-h-0 flex-1 flex-col">
              <div class="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5">
                <UIcon name="i-lucide-layers" class="size-4 text-muted" />
                <p class="flex-1 text-sm font-semibold text-highlighted">{{ t('room.panel.objects') }} <span class="font-normal text-muted">· {{ room.objects.length }}</span></p>
                <UButton icon="i-lucide-x" size="xs" color="neutral" variant="ghost" :aria-label="t('room.panel.closeObjects')" @click="panelOpen = false" />
              </div>
              <div class="border-b border-white/[0.08] p-2">
                <UInput v-model="listQuery" size="sm" icon="i-lucide-search" :placeholder="t('room.panel.search')" class="w-full" />
              </div>
              <ul ref="listRef" class="flex-1 overflow-y-auto p-1.5">
                <li v-for="row in objectRows" :key="row.id" :data-object-id="row.id">
                  <div
                    class="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition"
                    :class="row.id === selectedId ? 'bg-perlink-blue/15 ring-1 ring-perlink-blue/40' : 'hover:bg-elevated'"
                    role="button"
                    tabindex="0"
                    @click="focusFromList(row.id)"
                    @keydown.enter="focusFromList(row.id)"
                  >
                    <div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-elevated">
                      <img v-if="thumbnails[row.type]" :src="thumbnails[row.type]" :alt="row.name" class="size-8 object-contain">
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-sm font-medium text-highlighted">{{ row.name }}</p>
                      <p class="flex items-center gap-1 truncate text-xs text-muted">
                        {{ row.place }}
                        <UIcon v-if="row.linked" name="i-lucide-link" class="size-3 text-perlink-blue" />
                      </p>
                    </div>
                    <UButton
                      icon="i-lucide-trash-2"
                      size="xs"
                      color="error"
                      variant="ghost"
                      class="opacity-60 group-hover:opacity-100"
                      :aria-label="t('room.panel.deleteObject', { name: row.name })"
                      @click.stop="removeObject(row.id)"
                    />
                  </div>
                </li>
                <li v-if="objectRows.length === 0" class="px-3 py-8 text-center text-sm text-muted">
                  {{ room.objects.length ? t('room.panel.noMatch') : t('room.panel.empty') }}
                </li>
              </ul>
            </div>
          </Transition>
        </div>
      </Transition>
    </div>

    <!-- Camera controls -->
    <div class="absolute right-2 top-16 flex flex-col items-center gap-2 sm:right-3">
      <div data-tour="camera" class="flex flex-col items-center gap-1 rounded-2xl bg-default/70 p-1 shadow-lg ring-1 ring-white/10 backdrop-blur-xl">
        <UTooltip :text="t('room.camera.zoomIn')" :content="{ side: 'left' }">
          <UButton icon="i-lucide-plus" color="neutral" variant="ghost" :aria-label="t('room.camera.zoomIn')" @click="canvasRef?.zoomBy(0.8)" />
        </UTooltip>
        <UTooltip :text="t('room.camera.zoomOut')" :content="{ side: 'left' }">
          <UButton icon="i-lucide-minus" color="neutral" variant="ghost" :aria-label="t('room.camera.zoomOut')" @click="canvasRef?.zoomBy(1.25)" />
        </UTooltip>
        <UTooltip :text="t('room.camera.resetView')" :content="{ side: 'left' }">
          <UButton icon="i-lucide-scan" color="neutral" variant="ghost" :aria-label="t('room.camera.resetView')" @click="canvasRef?.resetView()" />
        </UTooltip>
      </div>

      <!-- Selected object: tap to open its details -->
      <UTooltip v-if="selectedObject && selectedItem" class="max-lg:hidden" :text="showingDetail ? t('room.camera.hideDetails') : t('room.camera.editObject', { name: objectName(selectedItem) })" :content="{ side: 'left' }">
        <button
          type="button"
          class="relative flex size-12 items-center justify-center rounded-2xl bg-default/70 shadow-lg ring-1 backdrop-blur-xl transition"
          :class="showingDetail ? 'ring-perlink-blue/60 bg-perlink-blue/15' : 'ring-white/10 hover:bg-elevated'"
          :aria-label="t('room.camera.editObject', { name: objectName(selectedItem) })"
          @click="toggleDetail"
        >
          <img v-if="thumbnails[selectedItem.type]" :src="thumbnails[selectedItem.type]" :alt="objectName(selectedItem)" class="size-9 object-contain">
          <UIcon v-else name="i-lucide-box" class="size-5" />
          <span v-if="!showingDetail" class="absolute -right-0.5 -top-0.5 flex size-3">
            <span class="absolute inline-flex size-full animate-ping rounded-full bg-perlink-blue opacity-75" />
            <span class="relative inline-flex size-3 rounded-full bg-perlink-blue shadow-[0_0_8px_2px] shadow-perlink-blue/70 ring-2 ring-default" />
          </span>
        </button>
      </UTooltip>
    </div>

    <!-- Navigation hint -->
    <p class="pointer-events-none absolute left-1/2 top-16 hidden -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-xs text-white/80 backdrop-blur sm:block">
      {{ t('room.hint.navigation') }}
    </p>

    <!-- Bottom area: inventory bar -->
    <div ref="barRef" class="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-2 sm:p-3">
      <!-- FPS readout (bottom right, above the bar) -->
      <div v-if="stats" class="flex w-full justify-end">
        <div
          class="pointer-events-auto flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white/85 ring-1 ring-white/10 backdrop-blur-md"
          :title="`${t('room.stats.title', { drawCalls: stats.drawCalls, triangles: stats.triangles.toLocaleString(), cap: stats.cap })}${stats.cap < 60 ? ` ${t('room.stats.idleParen')}` : ''}`"
        >
          <span class="size-1.5 rounded-full" :class="fpsColor" />
          {{ t('room.stats.fps', { fps: stats.fps }) }}
          <span class="text-white/50">· {{ RENDERER_LABEL[stats.renderer] ?? stats.renderer }}</span>
          <span v-if="stats.cap < 60" class="text-white/50">{{ t('room.stats.idle') }}</span>
        </div>
      </div>

      <!-- Phones and tablets: the picked object, plainly, with a button to
           its details (a chip at the side went unnoticed) -->
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-3 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="translate-y-3 opacity-0"
      >
        <div
          v-if="selectedObject && selectedItem && !showingDetail"
          class="pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl bg-default/85 p-2 shadow-xl ring-1 ring-perlink-blue/40 backdrop-blur-xl lg:hidden"
        >
          <button type="button" class="flex min-w-0 flex-1 items-center gap-2.5 text-left" @click="openPanel('detail')">
            <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-elevated">
              <img v-if="thumbnails[selectedItem.type]" :src="thumbnails[selectedItem.type]" :alt="objectName(selectedItem)" class="size-10 object-contain">
              <UIcon v-else name="i-lucide-box" class="size-5" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold text-highlighted">{{ objectName(selectedItem) }}</span>
              <span class="block truncate text-xs text-muted">{{ selectedItem.wallMounted ? t('room.detail.dragWall') : t('room.detail.dragFloor') }}</span>
            </span>
          </button>
          <UButton icon="i-lucide-sliders-horizontal" :label="t('room.selection.edit')" class="shrink-0" @click="openPanel('detail')" />
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" class="shrink-0" :aria-label="t('room.selection.deselect')" @click="selectedId = null" />
        </div>
      </Transition>

      <!-- Inventory bar -->
      <div data-tour="tray" class="pointer-events-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-default/75 ring-1 ring-white/10 shadow-xl backdrop-blur-xl">
        <!-- Tray -->
        <div v-show="trayOpen" class="border-b border-default">
          <!-- Catalog items -->
          <!-- Premium: try anything, the pack is needed to publish -->
          <div v-if="activeCategory === 'premium'" class="flex items-center gap-2 border-b border-default bg-gradient-to-r from-amber-400/15 via-pink-500/10 to-transparent px-3 py-2">
            <UIcon name="i-lucide-crown" class="size-4 shrink-0 text-amber-500" />
            <p class="min-w-0 flex-1 text-xs text-muted">{{ allPremiumOwned ? t('room.packs.trayOwned') : t('room.packs.trayLocked') }}</p>
            <UButton size="xs" color="neutral" variant="outline" icon="i-lucide-store" :label="t('room.packs.seeMarket')" to="/3d-room-packs" target="_blank" />
          </div>
          <div v-if="activeCategory" class="flex gap-2 overflow-x-auto scroll-fade-x p-3 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
            <button
              v-for="item in activeItems"
              :key="item.type"
              type="button"
              class="group flex w-20 shrink-0 touch-pan-x flex-col items-center gap-1 rounded-xl border border-default bg-elevated/50 p-1.5 transition hover:-translate-y-0.5 hover:border-perlink-blue hover:shadow-md sm:w-24"
              :title="t('room.tray.addItem')"
              @pointerdown="onItemPointerDown($event, item.type)"
              @click.prevent
            >
              <div class="relative flex aspect-square w-full items-center justify-center" :class="item.pack && 'rounded-lg bg-gradient-to-br from-rose-300/30 to-fuchsia-400/20'">
                <img v-if="thumbnails[item.type]" :src="thumbnails[item.type]" :alt="objectName(item)" class="size-full object-contain transition group-hover:scale-105" draggable="false">
                <USkeleton v-else class="size-3/4 rounded-lg" />
                <span v-if="item.pack" class="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full shadow" :class="packOwned(item.pack) ? 'bg-gradient-to-br from-amber-300 to-pink-400 text-white' : 'bg-black/60 text-white'">
                  <UIcon :name="packOwned(item.pack) ? 'i-lucide-crown' : 'i-lucide-lock'" class="size-3" />
                </span>
              </div>
              <span class="w-full truncate text-center text-[11px] font-medium text-default">{{ objectName(item) }}</span>
            </button>
          </div>

          <!-- Room style -->
          <div v-else-if="activeTab === 'room'" class="flex items-stretch gap-4 overflow-x-auto scroll-fade-x p-3 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
            <div class="shrink-0">
              <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('room.roomStyle.style') }}</p>
              <div class="flex gap-2">
                <button
                  v-for="preset in ROOM_STYLE_PRESETS"
                  :key="preset.name"
                  type="button"
                  class="w-28 overflow-hidden rounded-xl border-2 text-left transition"
                  :class="isActivePreset(preset.style) ? 'border-perlink-blue' : 'border-default hover:border-accented'"
                  @click="updateStyle(preset.style)"
                >
                  <div class="flex h-20 items-center justify-center bg-elevated/60">
                    <img v-if="styleThumbnails[preset.name]" :src="styleThumbnails[preset.name]" :alt="styleName(preset.name)" class="size-full object-contain">
                    <USkeleton v-else class="size-3/4 rounded-lg" />
                  </div>
                  <p class="truncate px-2 py-1 text-[11px] font-medium text-default">{{ styleName(preset.name) }}</p>
                </button>
              </div>
            </div>

            <div class="shrink-0">
              <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('room.roomStyle.floor') }}</p>
              <div class="flex gap-2">
                <button
                  v-for="floor in floorOptions"
                  :key="floor.value"
                  type="button"
                  class="w-16 overflow-hidden rounded-xl border-2 text-left transition"
                  :class="room.style.floorMaterial === floor.value ? 'border-perlink-blue' : 'border-default hover:border-accented'"
                  @click="updateStyle({ floorMaterial: floor.value })"
                >
                  <div class="h-12" :style="{ backgroundColor: room.style.floorColor, backgroundImage: floorPreviews[floor.value] ? `url(${floorPreviews[floor.value]})` : undefined, backgroundSize: 'cover', backgroundBlendMode: 'multiply' }" />
                  <p class="px-1.5 py-1 text-[11px] text-default">{{ floor.label }}</p>
                </button>
              </div>
            </div>

            <div v-if="(room.style.theme ?? 'classic') === 'classic'" class="shrink-0">
              <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('room.roomStyle.wall') }}</p>
              <div class="flex gap-2">
                <button
                  v-for="wall in wallFinishOptions"
                  :key="wall.value"
                  type="button"
                  class="w-16 overflow-hidden rounded-xl border-2 text-left transition"
                  :class="(room.style.wallMaterial ?? 'paint') === wall.value ? 'border-perlink-blue' : 'border-default hover:border-accented'"
                  @click="updateStyle({ wallMaterial: wall.value })"
                >
                  <div class="h-12" :style="{ backgroundColor: room.style.wallColor, backgroundImage: wallPreviews[wall.value] ? `url(${wallPreviews[wall.value]})` : undefined, backgroundSize: 'cover', backgroundBlendMode: 'multiply' }" />
                  <p class="truncate px-1.5 py-1 text-[11px] text-default">{{ wall.label }}</p>
                </button>
              </div>
            </div>

            <div class="shrink-0">
              <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('room.roomStyle.colors') }}</p>
              <div class="flex gap-3">
                <label v-for="field in colorFields" :key="field.key" class="flex cursor-pointer flex-col items-center gap-1">
                  <span class="relative size-11 rounded-full border-2 border-white shadow" :style="{ background: room.style[field.key] }">
                    <input type="color" class="absolute inset-0 cursor-pointer opacity-0" :value="room.style[field.key]" @input="updateStyle({ [field.key]: ($event.target as HTMLInputElement).value })">
                  </span>
                  <span class="text-[11px] text-default">{{ field.label }}</span>
                </label>
              </div>
            </div>

            <div class="shrink-0">
              <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{{ t('room.roomStyle.size') }}</p>
              <div class="space-y-1">
                <div v-for="dim in sizeFields" :key="dim.key" class="flex items-center gap-1">
                  <span class="w-12 text-[11px] text-muted">{{ dim.label }}</span>
                  <UButton size="xs" icon="i-lucide-minus" color="neutral" variant="soft" @click="stepSize(dim, -1)" />
                  <span class="w-12 text-center text-xs tabular-nums text-highlighted">{{ t('room.roomStyle.meters', { n: room.style[dim.key] }) }}</span>
                  <UButton size="xs" icon="i-lucide-plus" color="neutral" variant="soft" @click="stepSize(dim, 1)" />
                </div>
              </div>
            </div>
          </div>

          <!-- Land (scenery outside the room) -->
          <div v-else-if="activeTab === 'land'" class="flex items-stretch gap-3 overflow-x-auto scroll-fade-x p-3 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
            <button
              v-for="land in LANDS"
              :key="land.id"
              type="button"
              class="group w-44 shrink-0 overflow-hidden rounded-xl border-2 text-left transition"
              :class="(room.land ?? 'island') === land.id ? 'border-perlink-blue' : 'border-default hover:border-accented'"
              @click="room = { ...room, land: land.id }"
            >
              <!-- What the land looks like around a room -->
              <div class="relative aspect-[5/3] overflow-hidden" :style="{ background: land.preview }">
                <img :src="land.thumbnail" :alt="label(`room.lands.${land.id}.name`, land.name)" loading="lazy" decoding="async" class="size-full object-cover transition duration-300 group-hover:scale-105">
                <span v-if="(room.land ?? 'island') === land.id" class="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-perlink-blue text-white shadow">
                  <UIcon name="i-lucide-check" class="size-3.5" />
                </span>
              </div>
              <div class="p-2">
                <p class="text-sm font-semibold text-highlighted">{{ label(`room.lands.${land.id}.name`, land.name) }}</p>
                <p class="line-clamp-2 text-[11px] leading-snug text-muted">{{ label(`room.lands.${land.id}.description`, land.description) }}</p>
              </div>
            </button>
          </div>

          <!-- Music -->
          <div v-else-if="activeTab === 'music'" class="flex items-stretch gap-2 overflow-x-auto scroll-fade-x p-3 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              class="flex w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-2 text-center transition"
              :class="!musicTrackId ? 'border-perlink-blue bg-perlink-blue/5' : 'border-default hover:border-accented'"
              @click="selectTrack(null)"
            >
              <UIcon name="i-lucide-volume-x" class="size-6 text-muted" />
              <span class="text-sm font-semibold text-highlighted">{{ t('room.music.none') }}</span>
            </button>

            <div
              v-for="track in ROOM_MUSIC"
              :key="track.id"
              class="flex w-52 shrink-0 cursor-pointer items-center gap-3 rounded-xl border-2 p-2.5 transition"
              :class="musicTrackId === track.id ? 'border-perlink-blue bg-perlink-blue/5' : 'border-default hover:border-accented'"
              role="button"
              tabindex="0"
              @click="selectTrack(track.id)"
              @keydown.enter="selectTrack(track.id)"
            >
              <UButton
                :icon="previewingId === track.id && previewPlaying ? 'i-lucide-pause' : 'i-lucide-play'"
                :color="musicTrackId === track.id ? 'primary' : 'neutral'"
                :variant="musicTrackId === track.id ? 'solid' : 'soft'"
                class="shrink-0 rounded-full"
                :aria-label="t('room.music.previewTrack', { title: track.title })"
                :disabled="missingTracks.has(track.id)"
                @click.stop="togglePreview(track.id)"
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-highlighted">{{ track.title }}</p>
                <p class="truncate text-xs text-muted">
                  {{ missingTracks.has(track.id) ? t('room.music.fileMissing') : `${label(`room.music.moods.${track.id}`, track.mood)} · ${track.duration}` }}
                </p>
                <p class="truncate text-[11px] text-dimmed">{{ track.artist }}</p>
              </div>
            </div>

            <div class="flex w-44 shrink-0 flex-col justify-center gap-2 rounded-xl bg-elevated/60 px-3">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-volume-2" class="size-4 text-muted" />
                <USlider :model-value="Math.round(musicVolume * 100)" :min="0" :max="100" :step="5" class="flex-1" @update:model-value="setVolume(Number($event) / 100)" />
              </div>
              <USwitch
                :model-value="musicAutoplay"
                :disabled="!musicTrackId"
                size="sm"
                :label="t('room.music.autoplay')"
                @update:model-value="setMusic({ autoplay: $event })"
              />
              <p class="text-[11px] leading-snug text-dimmed">
                {{ musicAutoplay ? t('room.music.autoplayOn') : t('room.music.autoplayOff') }} {{ t('room.music.creditPrefix') }}
                <a href="https://pixabay.com/music/" target="_blank" rel="noopener noreferrer" class="underline hover:text-default">Pixabay</a>.
              </p>
            </div>
          </div>

          <!-- Day & night -->
          <div v-else-if="activeTab === 'time'" class="flex items-stretch gap-3 overflow-x-auto scroll-fade-x p-3 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
            <button
              v-for="mode in dayNightModes"
              :key="mode.value"
              type="button"
              class="flex w-32 shrink-0 flex-col gap-1 rounded-xl border-2 p-2.5 text-left transition"
              :class="room.environment.mode === mode.value ? 'border-perlink-blue bg-perlink-blue/5' : 'border-default hover:border-accented'"
              @click="updateEnvironment({ mode: mode.value })"
            >
              <UIcon :name="mode.icon" class="size-6" :class="mode.iconClass" />
              <span class="text-sm font-semibold text-highlighted">{{ mode.label }}</span>
              <span class="text-[11px] leading-snug text-muted">{{ mode.description }}</span>
            </button>

            <div v-if="room.environment.mode === 'cycle'" class="flex shrink-0 flex-col justify-center gap-2 rounded-xl bg-elevated/60 px-3">
              <div v-for="phase in cycleFields" :key="phase.key" class="flex items-center gap-1">
                <UIcon :name="phase.icon" class="size-4 text-muted" />
                <span class="w-10 text-xs text-muted">{{ phase.label }}</span>
                <UButton size="xs" icon="i-lucide-minus" color="neutral" variant="soft" @click="stepCycle(phase.key, -0.5)" />
                <span class="w-14 text-center text-xs tabular-nums text-highlighted">{{ t('room.time.minutes', { n: room.environment[phase.key] }) }}</span>
                <UButton size="xs" icon="i-lucide-plus" color="neutral" variant="soft" @click="stepCycle(phase.key, 0.5)" />
              </div>
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="flex items-center gap-1 overflow-x-auto scroll-fade-x p-1.5 max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            class="flex shrink-0 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition sm:flex-row sm:gap-1.5 sm:text-sm"
            :class="activeTab === tab.value && trayOpen ? 'bg-perlink-blue text-white shadow' : 'text-muted hover:bg-elevated'"
            @click="selectTab(tab.value)"
          >
            <UIcon :name="tab.icon" class="size-5 sm:size-4" />
            {{ tab.label }}
          </button>
          <UButton
            class="ml-auto shrink-0"
            :icon="trayOpen ? 'i-lucide-chevron-down' : 'i-lucide-chevron-up'"
            color="neutral"
            variant="ghost"
            :aria-label="trayOpen ? t('room.tray.hide') : t('room.tray.show')"
            @click="trayOpen = !trayOpen"
          />
        </div>
      </div>
    </div>

    <!-- Drag ghost -->
    <div
      v-if="drag.active && drag.type"
      class="pointer-events-none fixed z-50 size-20 -translate-x-1/2 -translate-y-1/2 transition-opacity"
      :class="drag.overStage ? 'opacity-100' : 'opacity-50'"
      :style="{ left: `${drag.x}px`, top: `${drag.y}px` }"
    >
      <img v-if="thumbnails[drag.type]" :src="thumbnails[drag.type]" alt="" class="size-full object-contain drop-shadow-xl">
    </div>

    <!-- First-run hint -->
    <p
      v-if="room.objects.length === 0"
      class="pointer-events-none absolute inset-x-0 top-1/3 text-center text-sm font-medium text-white drop-shadow"
    >
      {{ t('room.hint.firstRun') }}
    </p>
    <ClientOnly><RoomCoachMarks v-model:open="coachOpen" :paused="tourOpen" :username="username" /></ClientOnly>
    <RoomTourRecorder v-if="username" v-model:open="tourOpen" :room="room" :username="username" :site-name="siteName || username" :still="videoStill" :link="videoLink" :live-issue="liveIssue" :go-live="goLive" />
  </div>
</template>

<script setup lang="ts">
import { nanoid } from 'nanoid'
import type { AvatarPose, DayNightMode, FloorMaterial, RoomAvatar, RoomConfig, RoomObject, RoomObjectLink, RoomStyle, WallMaterial, WallSide } from '~/types/room'
import { AVATAR_ACCESSORIES, AVATAR_GREETING_MAX, AVATAR_HAIR_COLORS, AVATAR_HAIRS, AVATAR_POSES, AVATAR_SKINS, avatarLook } from '~/types/room'
import { ROOM_CATALOG, CATALOG_BY_TYPE, CATEGORY_LABELS, preloadDungeonModels, type CatalogCategory } from '~/utils/room/catalog'
import type { ShopProduct } from '~/utils/room/productCard'
import type { ObjectPatch } from '~/utils/room/RoomScene'
import { createFloorTexture, createWallTexture } from '~/utils/room/RoomScene'
import type { DaylightState } from '~/utils/room/daylight'
import { ROOM_STYLE_PRESETS } from '~/data/roomPresets'
import { ROOM_MUSIC, MUSIC_BY_ID, ROOM_MUSIC_ENABLED } from '~/data/roomMusic'
import { LANDS } from '~/utils/room/lands'
import type { RoomSceneStats } from '~/utils/room/RoomScene'
import { MAX_MODEL_BYTES, MAX_ROOM_MODELS, minPlanFor } from '#shared/plans'

// Pinch zooms the camera, never the page
usePreventPageZoom()

const props = defineProps<{
  saving?: boolean
  publishing?: boolean
  dirty?: boolean
  /** For the room tour video's titles */
  username?: string
  siteName?: string
  /** Products from the site's products block, for product stands */
  products?: ShopProduct[]
  /** Open the room video dialog as soon as the editor is up */
  autoRecord?: boolean
  shopAccent?: string
  /** For the room video: the site's address, and whether that link shows this room yet */
  videoLink?: string
  liveIssue?: 'unpublished' | 'hidden' | 'draft' | null
  goLive?: () => Promise<boolean>
}>()

const productOptions = computed(() => (props.products ?? []).map(p => ({ value: p.id, label: p.name })))

// Room video (RoomTourRecorder), opened from the site editor's "Share a room
// video" (autoRecord). While it's open the editor's scene pauses so the
// recording gets the whole GPU, and the controls hide. Closing it goes back
// to where it was opened from.
const tourOpen = ref(false)
// First-visit walkthrough (RoomCoachMarks); the "?" button replays it
const coachOpen = ref(false)
onMounted(() => {
  if (props.autoRecord && props.username) tourOpen.value = true
})
watch(tourOpen, (open, wasOpen) => {
  canvasRef.value?.setPaused(open)
  if (wasOpen && !open && props.autoRecord) emit('back')
})
/** The video preview: a picture of the editor's view, once its models are in */
async function videoStill(light: DaylightState) {
  const until = performance.now() + 6000
  while ((!canvasRef.value || canvasRef.value.isLoading()) && performance.now() < until) await new Promise(r => setTimeout(r, 150))
  return canvasRef.value?.snapshot(light, 1400) ?? null
}

const emit = defineEmits<{
  back: []
  save: []
  publish: []
}>()

const room = defineModel<RoomConfig>('room', { required: true })

const { t, te } = useI18n()
/** Translated label, or the data file's own text when there's no key for it */
const label = (key: string, fallback: string) => (te(key) ? t(key) : fallback)
const objectName = (item: { type: string; name: string }) => label(`room.objects.${item.type}`, item.name)
const styleName = (name: string) => label(`room.styles.${name.toLowerCase().replace(/\s+/g, '-')}`, name)

type Tab = CatalogCategory | 'room' | 'land' | 'time' | 'music'

const canvasRef = ref<{ snapshot: (light?: number | DaylightState, maxWidth?: number) => Promise<Blob | null>; isLoading: () => boolean; resetView: () => void; zoomBy: (factor: number) => void; focusObject: (id: string) => void; setPaused: (paused: boolean) => void; ridersOf: (id: string) => string[]; getDropTarget: (x: number, y: number, wall: boolean) => { position: [number, number, number]; wall?: WallSide } | null } | null>(null)
const barRef = ref<HTMLElement | null>(null)
const selectedId = ref<string | null>(null)
const activeTab = ref<Tab>('furniture')
const trayOpen = ref(true)
// The editor opens in daylight, whatever the time, so everything can be seen
// while arranging it; the sun/moon button previews the night
const previewMode = ref<'day' | 'night'>('day')
/** Which renderer drew the frame, next to the FPS (for testing WebGPU on devices) */
const RENDERER_LABEL: Record<string, string> = { webgl: 'WebGL', webgpu: 'WebGPU', webgl2: 'WebGL 2' }

/** Rendering stats from the scene, for the FPS readout */
const stats = ref<RoomSceneStats | null>(null)
const fpsColor = computed(() => {
  if (!stats.value) return ''
  // Judge against the current cap: 30 fps while idle is on purpose
  const ratio = stats.value.fps / stats.value.cap
  return ratio >= 0.85 ? 'bg-emerald-400' : ratio >= 0.5 ? 'bg-amber-400' : 'bg-red-500'
})

/** Left objects panel: collapsed to a button, or open on the list or the selected object's details */
const panelOpen = ref(false)
const panelView = ref<'list' | 'detail'>('list')
const showingDetail = computed(() => panelOpen.value && panelView.value === 'detail')
const listQuery = ref('')
const thumbnails = useRoomThumbnails()
const styleThumbnails = useRoomStyleThumbnails()

function isActivePreset(style: Partial<RoomStyle>) {
  const current = room.value.style
  return (current.theme ?? 'classic') === (style.theme ?? 'classic') && current.wallColor === style.wallColor && current.floorColor === style.floorColor
}

const CATEGORY_ICONS: Record<CatalogCategory, string> = {
  premium: 'i-lucide-crown',
  me: 'i-lucide-smile',
  shop: 'i-lucide-shopping-bag',
  furniture: 'i-lucide-sofa',
  lighting: 'i-lucide-lamp',
  decor: 'i-lucide-sprout',
  wall: 'i-lucide-frame',
  tech: 'i-lucide-monitor',
  dungeon: 'i-lucide-castle',
}

const tabs = computed<{ value: Tab; label: string; icon: string }[]>(() => [
  ...(Object.keys(CATEGORY_LABELS) as CatalogCategory[]).map(c => ({ value: c, label: label(`room.categories.${c}`, CATEGORY_LABELS[c]), icon: CATEGORY_ICONS[c] })),
  { value: 'room', label: t('room.tabs.room'), icon: 'i-lucide-paint-roller' },
  { value: 'land', label: t('room.tabs.land'), icon: 'i-lucide-mountain-snow' },
  { value: 'time', label: t('room.tabs.time'), icon: 'i-lucide-sun-moon' },
  ...(ROOM_MUSIC_ENABLED ? [{ value: 'music' as const, label: t('room.tabs.music'), icon: 'i-lucide-music' }] : []),
])

const activeCategory = computed(() => (activeTab.value in CATEGORY_LABELS ? (activeTab.value as CatalogCategory) : null))
const activeItems = computed(() => ROOM_CATALOG.filter(i => i.category === activeCategory.value))

// Premium items (room packs): anyone can place them; publishing needs the pack
const roomPacks = useRoomPacks()
onMounted(() => roomPacks.ensure())
const packOwned = (pack: string) => roomPacks.owns(pack)
const allPremiumOwned = computed(() => !!roomPacks.state.value?.packs.length && roomPacks.state.value.packs.every(p => p.owned))

const palette = ['#f5f5f2', '#2f2f36', '#8b5e3c', '#d9b382', '#c0605a', '#e76f51', '#e9c46a', '#4f8a4b', '#2a9d8f', '#6c8ebf', '#8338ec', '#ff4fd8']

const wallOptions = computed(() => [
  { label: t('room.places.backWall'), value: 'back' },
  { label: t('room.places.leftWall'), value: 'left' },
])

const FLOOR_MATERIALS: FloorMaterial[] = ['wood', 'tile', 'carpet', 'concrete']
const floorOptions = computed(() => FLOOR_MATERIALS.map(value => ({ value, label: t(`room.roomStyle.floors.${value}`) })))
const WALL_MATERIALS: WallMaterial[] = ['paint', 'plaster', 'brick', 'panel', 'stripes']
const wallFinishOptions = computed(() => WALL_MATERIALS.map(value => ({ value, label: t(`room.roomStyle.walls.${value}`) })))

const colorFields = computed(() => (['wallColor', 'floorColor', 'trimColor'] as const).map(key => ({ key, label: t(`room.roomStyle.colorFields.${key}`) })))

type SizeField = { key: 'width' | 'depth' | 'height'; label: string; min: number; max: number; step: number }
const sizeFields = computed<SizeField[]>(() => [
  { key: 'width', label: t('room.roomStyle.sizeFields.width'), min: 4, max: 10, step: 0.5 },
  { key: 'depth', label: t('room.roomStyle.sizeFields.depth'), min: 4, max: 10, step: 0.5 },
  { key: 'height', label: t('room.roomStyle.sizeFields.height'), min: 2.6, max: 4, step: 0.2 },
])

const DAY_NIGHT_MODES: { value: DayNightMode; icon: string; iconClass: string }[] = [
  { value: 'auto', icon: 'i-lucide-clock', iconClass: 'text-perlink-blue' },
  { value: 'cycle', icon: 'i-lucide-refresh-cw', iconClass: 'text-violet-500' },
  { value: 'day', icon: 'i-lucide-sun', iconClass: 'text-amber-500' },
  { value: 'night', icon: 'i-lucide-moon', iconClass: 'text-indigo-500' },
]
const dayNightModes = computed(() => DAY_NIGHT_MODES.map(mode => ({
  ...mode,
  label: t(`room.time.modes.${mode.value}.label`),
  description: t(`room.time.modes.${mode.value}.description`),
})))

const cycleFields = computed<{ key: 'dayMinutes' | 'nightMinutes'; label: string; icon: string }[]>(() => [
  { key: 'dayMinutes', label: t('room.time.day'), icon: 'i-lucide-sun' },
  { key: 'nightMinutes', label: t('room.time.night'), icon: 'i-lucide-moon' },
])

// Floor texture swatches, tinted with the floor color via CSS multiply
const floorPreviews = reactive<Partial<Record<FloorMaterial, string>>>({})
const wallPreviews = reactive<Partial<Record<WallMaterial, string>>>({})
onMounted(() => {
  for (const floor of FLOOR_MATERIALS) {
    const texture = createFloorTexture(floor, 3, 3)
    floorPreviews[floor] = (texture.image as HTMLCanvasElement).toDataURL('image/png')
    texture.dispose()
  }
  for (const wall of WALL_MATERIALS) {
    if (wall === 'paint') continue
    const texture = createWallTexture(wall, 1, 1)
    wallPreviews[wall] = (texture.image as HTMLCanvasElement).toDataURL('image/png')
    texture.dispose()
  }
})

// Numbered names (Chair 1, Chair 2) and where each object sits, for the object list
const objectRows = computed(() => {
  const totals: Record<string, number> = {}
  for (const o of room.value.objects) totals[o.type] = (totals[o.type] || 0) + 1
  const seen: Record<string, number> = {}
  const rows = room.value.objects.map((o) => {
    const item = CATALOG_BY_TYPE[o.type]
    seen[o.type] = (seen[o.type] || 0) + 1
    const base = item ? objectName(item) : o.type
    const name = totals[o.type]! > 1 ? `${base} ${seen[o.type]}` : base
    const place = item?.wallMounted
      ? (o.wall === 'left' ? t('room.places.leftWall') : t('room.places.backWall'))
      : (o.position[1] > 0.05 ? t('room.places.onFurniture') : t('room.places.floor'))
    return { id: o.id, type: o.type, name, place, linked: !!o.link?.url }
  })
  const query = listQuery.value.trim().toLowerCase()
  return query ? rows.filter(r => r.name.toLowerCase().includes(query) || r.place.toLowerCase().includes(query)) : rows
})

function openPanel(view: 'list' | 'detail') {
  useAnalytics().track('room_panel_open', { view, object: view === 'detail' ? selectedObject.value?.type : undefined, phone: window.innerWidth < 1024 })
  panelView.value = view
  panelOpen.value = true
}

/** The selected-object chip opens its details, or folds the panel away if they're showing */
function toggleDetail() {
  if (showingDetail.value) panelOpen.value = false
  else openPanel('detail')
}

/** Picking an object in the 3D view; on desktop there's room to show its details straight away */
function onCanvasSelect(id: string | null) {
  selectedId.value = id
  if (id && window.matchMedia('(min-width: 1024px)').matches) openPanel('detail')
}

function focusFromList(id: string) {
  selectedId.value = id
  canvasRef.value?.focusObject(id)
  panelView.value = 'detail'
}

function removeObject(id: string) {
  setObjects(room.value.objects.filter(o => o.id !== id))
  if (selectedId.value === id) selectedId.value = null
}

const selectedObject = computed(() => room.value.objects.find(o => o.id === selectedId.value) || null)
const selectedItem = computed(() => (selectedObject.value ? CATALOG_BY_TYPE[selectedObject.value.type] : undefined))
watch(selectedObject, (object) => {
  if (!object) panelView.value = 'list'
})

// Keep the selected object visible in the list, e.g. after picking it in the 3D view
const listRef = ref<HTMLElement | null>(null)
watch([selectedId, panelOpen, panelView], async () => {
  if (!selectedId.value || !panelOpen.value || panelView.value !== 'list') return
  await nextTick()
  // The list may still be mid-transition after opening or coming back from the details
  setTimeout(() => {
    listRef.value
      ?.querySelector(`[data-object-id="${selectedId.value}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, 160)
})

// ---------- Day/night preview ----------

const previewLabel = computed(() => t(`room.preview.${previewMode.value}`))

function toggleDayNight() {
  previewMode.value = previewMode.value === 'day' ? 'night' : 'day'
}

// On small screens give the room more space while an object is being edited
watch(selectedId, (id) => {
  if (id && window.innerWidth < 640) trayOpen.value = false
})

function selectTab(tab: Tab) {
  if (activeTab.value === tab) trayOpen.value = !trayOpen.value
  else {
    activeTab.value = tab
    trayOpen.value = true
  }
}

// ---------- Background music ----------

const musicTrackId = computed(() => room.value.music?.trackId ?? null)
const musicVolume = computed(() => room.value.music?.volume ?? 0.5)
const musicAutoplay = computed(() => room.value.music?.autoplay ?? false)
const previewingId = ref<string | null>(null)
const previewPlaying = ref(false)
const missingTracks = reactive(new Set<string>())
let previewAudio: HTMLAudioElement | null = null

function setMusic(patch: Partial<NonNullable<RoomConfig['music']>>) {
  room.value = { ...room.value, music: { trackId: musicTrackId.value, volume: musicVolume.value, autoplay: musicAutoplay.value, ...patch } }
}

function selectTrack(trackId: string | null) {
  setMusic({ trackId })
  if (trackId) playPreview(trackId)
  else stopPreview()
}

function setVolume(volume: number) {
  setMusic({ volume })
  if (previewAudio) previewAudio.volume = volume
}

function playPreview(trackId: string) {
  const track = MUSIC_BY_ID[trackId]
  if (!track || missingTracks.has(trackId)) return
  stopPreview()
  previewAudio = new Audio(track.src)
  previewAudio.volume = musicVolume.value
  previewAudio.loop = true
  previewAudio.addEventListener('error', () => {
    missingTracks.add(trackId)
    if (previewingId.value === trackId) stopPreview()
  })
  previewAudio.play().then(() => (previewPlaying.value = true)).catch(() => (previewPlaying.value = false))
  previewingId.value = trackId
}

function stopPreview() {
  previewAudio?.pause()
  previewAudio = null
  previewingId.value = null
  previewPlaying.value = false
}

function togglePreview(trackId: string) {
  if (previewingId.value === trackId && previewPlaying.value) stopPreview()
  else playPreview(trackId)
}

let checkedTracks = false

// Stop previews when leaving the Music tab; flag tracks whose file is missing
watch(activeTab, (tab) => {
  if (tab === 'dungeon') preloadDungeonModels()
  if (tab !== 'music') return stopPreview()
  if (checkedTracks) return
  checkedTracks = true
  for (const track of ROOM_MUSIC) {
    fetch(track.src, { method: 'HEAD' })
      .then((res) => { if (!res.ok) missingTracks.add(track.id) })
      .catch(() => missingTracks.add(track.id))
  }
})

// ---------- History (undo / redo) ----------

const history = ref<string[]>([JSON.stringify(room.value)])
const historyIndex = ref(0)
let restoring = false
let historyTimer: ReturnType<typeof setTimeout> | undefined

watch(room, (value) => {
  if (restoring) return
  clearTimeout(historyTimer)
  // Group rapid changes (color drags, typing) into one undo step
  historyTimer = setTimeout(() => {
    const snapshot = JSON.stringify(value)
    if (snapshot === history.value[historyIndex.value]) return
    history.value = [...history.value.slice(0, historyIndex.value + 1), snapshot].slice(-60)
    historyIndex.value = history.value.length - 1
  }, 300)
}, { deep: true })

const canUndo = computed(() => historyIndex.value > 0)
const canRedo = computed(() => historyIndex.value < history.value.length - 1)

function restore(index: number) {
  restoring = true
  historyIndex.value = index
  room.value = JSON.parse(history.value[index]!)
  if (selectedId.value && !room.value.objects.some(o => o.id === selectedId.value)) selectedId.value = null
  nextTick(() => (restoring = false))
}

function undo() {
  if (canUndo.value) restore(historyIndex.value - 1)
}

function redo() {
  if (canRedo.value) restore(historyIndex.value + 1)
}

// ---------- Editing ----------

function setObjects(objects: RoomObject[]) {
  room.value = { ...room.value, objects }
}

function addObject(type: string, position: [number, number, number], wall?: WallSide) {
  const item = CATALOG_BY_TYPE[type]
  if (!item) return
  // One character per room: adding it again goes to the one already there
  const character = item.greets ? room.value.objects.find(o => o.type === type) : undefined
  if (character) {
    selectedId.value = character.id
    canvasRef.value?.focusObject(character.id)
    openPanel('detail')
    return
  }
  const object: RoomObject = { id: nanoid(8), type, position, rotation: 0, scale: 1, ...(wall && { wall }) }
  // A new product stand shows the next product not on display yet
  if (item.productCard && props.products?.length) {
    const shown = new Set(room.value.objects.map(o => o.productId).filter(Boolean))
    object.productId = (props.products.find(p => !shown.has(p.id)) ?? props.products[0]!).id
  }
  setObjects([...room.value.objects, object])
  selectedId.value = object.id
  useAnalytics().track('room_object_added', { type, category: item.category, premium: !!item.pack, count: room.value.objects.length })
}

function addAtDefault(type: string) {
  const item = CATALOG_BY_TYPE[type]
  if (!item) return
  const { depth, height } = room.value.style
  // Nudge repeated taps so new objects don't stack exactly on top of each other
  const offset = (room.value.objects.length % 5) * 0.3 - 0.6
  if (item.wallMounted) addObject(type, [offset, Math.min(1.7, height - 0.6), -depth / 2], 'back')
  else addObject(type, [offset, 0, offset])
}

/** A drag finished: the dragged object plus anything that was resting on it, as one change */
function onObjectChange(changes: { id: string; patch: ObjectPatch }[]) {
  const byId = new Map(changes.map(c => [c.id, c.patch]))
  setObjects(room.value.objects.map(o => (byId.has(o.id) ? { ...o, ...byId.get(o.id) } : o)))
}

function updateSelected(patch: Partial<RoomObject>) {
  if (!selectedId.value) return
  setObjects(room.value.objects.map(o => (o.id === selectedId.value ? { ...o, ...patch } : o)))
}

// ---------- The owner's character (utils/room/avatarModel) ----------

const POSE_ICONS: Record<AvatarPose, string> = { stand: 'i-lucide-person-standing', walk: 'i-lucide-footprints', sit: 'i-lucide-armchair' }
const selectedLook = computed(() => avatarLook(selectedObject.value?.avatar))

function updateLook(patch: Partial<RoomAvatar>) {
  updateSelected({ avatar: { ...selectedLook.value, ...patch } })
}

type Spot = { position: [number, number, number]; rotation: number; pose: AvatarPose }

/** Seated on the room's first chair (facing the way it faces, at the desk in the starter room) */
const seatSpot = computed<Spot | null>(() => {
  const chair = room.value.objects.find(o => o.type === 'chair')
  return chair ? { position: [chair.position[0], chair.position[1], chair.position[2]], rotation: chair.rotation, pose: 'sit' } : null
})

/** Standing beside the room's first bookshelf, a step in front of it, facing the room */
const shelfSpot = computed<Spot | null>(() => {
  const shelf = room.value.objects.find(o => o.type === 'bookshelf')
  if (!shelf) return null
  const angle = (shelf.rotation * Math.PI) / 180
  // 0.8 m to its side and 0.45 m out, in the shelf's own directions
  const [dx, dz] = [0.8, 0.45]
  const x = shelf.position[0] + dx * Math.cos(angle) + dz * Math.sin(angle)
  const z = shelf.position[2] - dx * Math.sin(angle) + dz * Math.cos(angle)
  return { position: [x, 0, z], rotation: shelf.rotation, pose: 'stand' }
})

function placeCharacter(spot: Spot) {
  updateSelected({ position: spot.position, rotation: spot.rotation, avatar: { ...selectedLook.value, pose: spot.pose } })
  if (selectedId.value) canvasRef.value?.focusObject(selectedId.value)
}

// ---------- Picture frame photos ----------

const toast = useToast()
const photoInput = ref<HTMLInputElement | null>(null)
const photoUploading = ref(false)

/** Downscale to at most 1600px on the long side and re-encode as JPEG */
function resizePhoto(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const src = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(src)
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error(t('room.toast.imageProcessFailed')))), 'image/jpeg', 0.88)
    }
    img.onerror = () => {
      URL.revokeObjectURL(src)
      reject(new Error(t('room.toast.imageReadFailed')))
    }
    img.src = src
  })
}

async function onPhotoPicked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const targetId = selectedId.value
  if (!file || !targetId) return
  photoUploading.value = true
  try {
    const blob = await resizePhoto(file)
    const body = new FormData()
    body.append('file', new File([blob], 'photo.jpg', { type: 'image/jpeg' }))
    const { url } = await $fetch<{ url: string }>('/api/upload/room-image', { method: 'POST', body })
    // Apply to the frame that was selected when the upload started
    setObjects(room.value.objects.map(o => (o.id === targetId ? { ...o, image: url } : o)))
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } })?.data?.statusMessage || (error as Error).message
    toast.add({ title: t('room.toast.photoUploadFailed'), description: message, color: 'error' })
  } finally {
    photoUploading.value = false
  }
}

// ---------- Your own 3D models (model pedestals) ----------

interface RoomModel { id: string; url: string; thumb: string | null; name: string; size: number }

const modelInput = ref<HTMLInputElement | null>(null)
const modelUploading = ref(false)
/** The account's uploaded models and how many the plan keeps, once a pedestal is picked */
const modelLibrary = ref<{ models: RoomModel[]; used: number; limit: number } | null>(null)
const upgrade = useUpgradePrompt()
const confirmDialog = useConfirm()

watch(() => !!selectedItem.value?.customModel, async (pedestal) => {
  if (!pedestal || modelLibrary.value) return
  try {
    modelLibrary.value = await $fetch('/api/room-models')
  } catch {
    // Uploading still works; the list fills in after it
  }
}, { immediate: true })

/** A full plan asks for an upgrade before the file is picked, not after it uploads */
function pickModel() {
  const library = modelLibrary.value
  if (library && library.used >= library.limit && library.limit < MAX_ROOM_MODELS) {
    upgrade.open('models', minPlanFor('models', library.used + 1))
    return
  }
  modelInput.value?.click()
}

function modelError(title: string, description?: string) {
  toast.add({ title, description, color: 'error' })
}

async function onModelPicked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const targetId = selectedId.value
  if (!file || !targetId) return
  if (!/\.glb$/i.test(file.name)) return modelError(t('room.model.failed'), t('room.model.notGlb'))
  if (file.size > MAX_MODEL_BYTES) return modelError(t('room.model.failed'), t('room.model.tooBig'))
  modelUploading.value = true
  try {
    // Opened here first: a file three.js can't read is caught before it
    // uploads, and its picture is drawn for weak phones
    const { inspectModelFile } = await import('~/utils/room/customModels')
    let inspected: Awaited<ReturnType<typeof inspectModelFile>>
    try {
      inspected = await inspectModelFile(file)
    } catch {
      return modelError(t('room.model.failed'), t('room.model.unreadable'))
    }
    if (inspected.triangles > 300_000) {
      toast.add({ title: t('room.model.heavy', { n: inspected.triangles.toLocaleString() }), color: 'warning' })
    }
    const body = new FormData()
    body.append('file', file)
    if (inspected.thumb) body.append('thumb', new File([inspected.thumb], 'thumb', { type: inspected.thumb.type }))
    const { model } = await $fetch<{ model: RoomModel }>('/api/upload/room-model', { method: 'POST', body })
    if (modelLibrary.value) modelLibrary.value = { ...modelLibrary.value, models: [model, ...modelLibrary.value.models], used: modelLibrary.value.used + 1 }
    // On the pedestal that was selected when the upload started
    setObjects(room.value.objects.map(o => (o.id === targetId ? { ...o, model: model.url, modelThumb: model.thumb ?? undefined } : o)))
    useAnalytics().track('room_model_uploaded', { size: file.size, triangles: inspected.triangles })
  } catch (error) {
    if (upgrade.fromError(error)) return
    const message = (error as { data?: { statusMessage?: string } })?.data?.statusMessage || (error as Error).message
    modelError(t('room.model.failed'), message)
  } finally {
    modelUploading.value = false
  }
}

/** Gone from the account; pedestals in this room that showed it go back to empty */
async function deleteModel(model: RoomModel) {
  const ok = await confirmDialog({ title: t('room.model.deleteTitle'), description: t('room.model.deleteText', { name: model.name }), confirmLabel: t('common.delete'), color: 'error' })
  if (!ok) return
  try {
    await $fetch(`/api/room-models/${model.id}`, { method: 'DELETE' })
  } catch (error) {
    return modelError(t('room.model.failed'), (error as Error).message)
  }
  if (modelLibrary.value) modelLibrary.value = { ...modelLibrary.value, models: modelLibrary.value.models.filter(m => m.id !== model.id), used: Math.max(0, modelLibrary.value.used - 1) }
  if (room.value.objects.some(o => o.model === model.url)) {
    setObjects(room.value.objects.map(o => (o.model === model.url ? { ...o, model: undefined, modelThumb: undefined } : o)))
  }
  toast.add({ title: t('room.model.deleted') })
}

function updateLink(patch: Partial<RoomObjectLink>) {
  const current = selectedObject.value?.link || { label: '', url: '' }
  const link = { ...current, ...patch }
  updateSelected({ link: link.label || link.url ? link : undefined })
}

const wrapDegrees = (deg: number) => ((deg % 360) + 360) % 360

/** Rotate the selected object; things resting on it turn around its center with it */
function rotateBy(degrees: number) {
  const obj = selectedObject.value
  if (!obj) return
  const riders = new Set(canvasRef.value?.ridersOf(obj.id) ?? [])
  const angle = (degrees * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const [cx, , cz] = obj.position
  setObjects(room.value.objects.map((o) => {
    if (o.id === obj.id) return { ...o, rotation: wrapDegrees(o.rotation + degrees) }
    if (!riders.has(o.id)) return o
    // Same turn as the object's rotation around the vertical axis
    const dx = o.position[0] - cx
    const dz = o.position[2] - cz
    const x = Math.round((cx + dx * cos + dz * sin) * 1000) / 1000
    const z = Math.round((cz - dx * sin + dz * cos) * 1000) / 1000
    return { ...o, position: [x, o.position[1], z], rotation: wrapDegrees(o.rotation + degrees) }
  }))
}

function scaleBy(delta: number) {
  const obj = selectedObject.value
  if (!obj) return
  updateSelected({ scale: Math.round(Math.min(2, Math.max(0.5, obj.scale + delta)) * 100) / 100 })
}

function moveToWall(wall: WallSide) {
  const obj = selectedObject.value
  if (!obj) return
  const { width, depth } = room.value.style
  const [, y] = obj.position
  updateSelected({ wall, position: wall === 'back' ? [0, y, -depth / 2] : [-width / 2, y, 0] })
}

function duplicateSelected() {
  useAnalytics().track('room_object_duplicated', { type: selectedObject.value?.type })
  const obj = selectedObject.value
  // One character per room
  if (!obj || CATALOG_BY_TYPE[obj.type]?.greets) return
  const [x, y, z] = obj.position
  const offset: [number, number, number] = CATALOG_BY_TYPE[obj.type]?.wallMounted
    ? (obj.wall === 'left' ? [x, y, z + 0.6] : [x + 0.6, y, z])
    : [x + 0.5, y, z + 0.5]
  const copy: RoomObject = { ...obj, id: nanoid(8), position: offset, link: obj.link ? { ...obj.link } : undefined }
  setObjects([...room.value.objects, copy])
  selectedId.value = copy.id
}

function removeSelected() {
  useAnalytics().track('room_object_removed', { type: selectedObject.value?.type })
  if (selectedId.value) removeObject(selectedId.value)
}

function updateStyle(patch: Partial<RoomStyle>) {
  room.value = { ...room.value, style: { ...room.value.style, ...patch } }
}

function stepSize(dim: SizeField, direction: number) {
  const value = Math.round((room.value.style[dim.key] + dim.step * direction) * 10) / 10
  updateStyle({ [dim.key]: Math.min(dim.max, Math.max(dim.min, value)) })
}

function updateEnvironment(patch: Partial<RoomConfig['environment']>) {
  room.value = { ...room.value, environment: { ...room.value.environment, ...patch } }
}

function stepCycle(key: 'dayMinutes' | 'nightMinutes', delta: number) {
  updateEnvironment({ [key]: Math.min(60, Math.max(0.5, room.value.environment[key] + delta)) })
}

// ---------- Drag from the inventory (mouse and touch) ----------

const drag = reactive({ type: null as string | null, active: false, x: 0, y: 0, overStage: false })
let dragStart = { x: 0, y: 0 }

function onItemPointerDown(event: PointerEvent, type: string) {
  if (event.button !== 0) return
  drag.type = type
  drag.active = false
  dragStart = { x: event.clientX, y: event.clientY }
  window.addEventListener('pointermove', onDragMove, { passive: false })
  window.addEventListener('pointerup', onDragEnd)
  window.addEventListener('pointercancel', cancelDrag)
}

function onDragMove(event: PointerEvent) {
  const dx = event.clientX - dragStart.x
  const dy = event.clientY - dragStart.y
  if (!drag.active) {
    // Pulling up out of the tray starts a drag; sideways movement scrolls the tray
    if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) drag.active = true
    else if (Math.abs(dx) > 8) return cancelDrag()
    else return
  }
  event.preventDefault()
  drag.x = event.clientX
  drag.y = event.clientY
  const target = document.elementFromPoint(event.clientX, event.clientY)
  drag.overStage = !!target && !barRef.value?.contains(target)
}

function onDragEnd(event: PointerEvent) {
  const type = drag.type
  if (type) {
    if (!drag.active) addAtDefault(type)
    else if (drag.overStage) {
      const item = CATALOG_BY_TYPE[type]
      const target = canvasRef.value?.getDropTarget(event.clientX, event.clientY, !!item?.wallMounted)
      if (target) addObject(type, target.position, target.wall)
      else addAtDefault(type)
    }
  }
  cancelDrag()
}

function cancelDrag() {
  drag.type = null
  drag.active = false
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', onDragEnd)
  window.removeEventListener('pointercancel', cancelDrag)
}

// ---------- Keyboard ----------

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
  const mod = event.metaKey || event.ctrlKey
  const key = event.key.toLowerCase()

  if (mod && key === 's') {
    event.preventDefault()
    emit('save')
  } else if (mod && key === 'z') {
    event.preventDefault()
    if (event.shiftKey) redo()
    else undo()
  } else if (mod && key === 'y') {
    event.preventDefault()
    redo()
  } else if (mod && key === 'd') {
    event.preventDefault()
    duplicateSelected()
  } else if ((key === 'delete' || key === 'backspace') && selectedId.value) {
    event.preventDefault()
    removeSelected()
  } else if (key === 'escape') {
    selectedId.value = null
  } else if (key === 'r' && selectedId.value) {
    rotateBy(event.shiftKey ? -45 : 45)
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  cancelDrag()
  stopPreview()
})

// The page saves a picture of the room after each save
defineExpose({ snapshot: () => canvasRef.value?.snapshot() ?? Promise.resolve(null) })
</script>
