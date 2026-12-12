<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      id="default"
      v-model:open="open"
      v-model:collapsed="collapsed"
      collapsible
      mode="drawer"
      :menu="{ direction: 'right', handle: false }"
      resizable
      :min-size="16"
      :max-size="16"
      :default-size="16"
      :collapsed-size="4.5"
      :ui="{
        root: 'bg-paper border-r border-line',
        header: 'h-16',
        // Collapsed: room for the 44 px create button, centred, no sideways scroll
        body: collapsed ? 'px-3 overflow-x-hidden' : undefined,
        footer: 'border-t border-line',
        // Phone menu: one width on every page (it was as wide as its content)
        content: 'flex-col w-[min(20rem,calc(100%-2rem))]',
      }"
    >
      <template #header="{ collapsed }">
        <NuxtLink to="/" :aria-label="collapsed ? 'Perlink home' : undefined" class="flex items-center" :class="collapsed && 'w-full justify-center'">
          <AppLogo :variant="collapsed ? 'mark' : 'full'" :size="collapsed ? 28 : 30" :inverted="theme === 'dark'" />
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UButton
          to="/dashboard/new"
          size="lg"
          icon="i-lucide-plus"
          :label="collapsed ? undefined : t('nav.createSite')"
          :square="collapsed"
          :block="!collapsed"
          class="shrink-0"
          :class="collapsed && 'mx-auto'"
          :aria-label="collapsed ? t('nav.createSite') : undefined"
        />

        <UNavigationMenu
          :collapsed="collapsed"
          :items="navigationLinks"
          orientation="vertical"
          class="mt-3"
          :ui="{
            link: 'min-h-11 gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink-soft before:rounded-xl hover:text-ink hover:before:bg-sand/60 data-active:font-medium data-active:text-ink data-active:before:bg-sand',
            linkLeadingIcon: 'size-5 text-ink-muted group-data-active:text-tint',
          }"
        />

        <!-- Site setup progress, while a site editor is open -->
        <SiteSetupCard :collapsed="collapsed" />

        <!-- Upgrade (gives way to the setup card) -->
        <NuxtLink
          v-if="!collapsed && !setup?.visible.value && !hasPaidPlan"
          to="/dashboard/upgrade"
          class="group mt-4 block rounded-2xl bg-sand p-4 transition-colors hover:bg-sand-strong"
        >
          <!-- A seasonal sale takes its place while it's on -->
          <template v-if="promoView">
            <p class="flex items-center gap-2 text-sm font-medium text-ink">
              <span aria-hidden="true">{{ promoView.emoji }}</span>{{ promoView.title }}
            </p>
            <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">{{ promoView.short }}</p>
          </template>
          <template v-else>
            <div class="flex items-center gap-2">
              <MarketingMkOrb palette="sunset" :size="18" still />
              <p class="text-sm font-medium text-ink">{{ t('nav.proTitle') }}</p>
            </div>
            <p class="mt-1.5 text-xs leading-relaxed text-ink-muted">{{ t('nav.proText') }}</p>
          </template>
          <p class="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ink">
            {{ t('nav.seePlans') }}
            <UIcon name="i-lucide-arrow-right" class="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </p>
        </NuxtLink>

        <UNavigationMenu
          :collapsed="collapsed"
          :items="supportLinks"
          orientation="vertical"
          class="mt-auto"
          :ui="{
            link: 'min-h-11 gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink-soft before:rounded-xl hover:text-ink hover:before:bg-sand/60 data-active:font-medium data-active:text-ink data-active:before:bg-sand',
            linkLeadingIcon: 'size-5 text-ink-muted',
          }"
        />
      </template>

      <template #footer="{ collapsed }">
        <UserMenu :collapsed="collapsed" />
      </template>
    </UDashboardSidebar>
    <UDashboardSearch :groups="groups" />

    <slot />
    <BillingUpgradeDialog />
    <BillingPackDialog />
    <BillingTemplatePackDialog />
    <BillingCelebration />
    <SitePublishedSheet />
    <BillingCancelSheet />
    <HelpCenter :launcher="false" />
    <SupportChat />
  </UDashboardGroup>
</template>

<script setup lang="ts">
import type { User } from "#auth-utils";
import type { NavigationMenuItem } from "@nuxt/ui";

const { user: sessionUser, loggedIn } = useUserSession();
const user = sessionUser as Ref<User | null>;
const open = ref(false);

// Focus mode: the site editor gets the room, so the menu folds to icons
// there and comes back as it was elsewhere. The sidebar saves its state, so
// a flag remembers that the fold was ours: a reload outside the editor (or
// leaving it with a full page load) unfolds it again.
const route = useRoute();
const collapsed = ref(false);
const isEditor = computed(() => /^\/dashboard\/site\/[^/]+\/?$/.test(route.path));
const AUTO_FOLD_KEY = "perlink:sidebar-auto-folded";

function fold() {
  if (collapsed.value) return;
  collapsed.value = true;
  try { localStorage.setItem(AUTO_FOLD_KEY, "1"); } catch {}
}
function unfold() {
  let ours = false;
  try { ours = localStorage.getItem(AUTO_FOLD_KEY) === "1"; localStorage.removeItem(AUTO_FOLD_KEY); } catch {}
  if (ours) collapsed.value = false;
}

watch(isEditor, (editing, wasEditing) => {
  if (editing && !wasEditing) fold();
  else if (!editing && wasEditing) unfold();
});
// The sidebar restores its saved state on mount, so decide after that
onMounted(() => nextTick(() => (isEditor.value ? fold() : unfold())));

const helpOpen = useHelpCenter();
const supportOpen = useSupportChat();
const { current: setup } = useSiteSetup();

// The upgrade card is for free accounts
const { info: billing, ensure: ensureBilling } = useBilling();
const hasPaidPlan = computed(() => !!billing.value && billing.value.plan !== "free");
onMounted(() => { if (loggedIn.value) ensureBilling(); });

const { t } = useI18n();
const { view: promoView } = usePromo();

const navigationLinks = computed<NavigationMenuItem[]>(() => [
  { label: t("nav.home"), icon: "i-lucide-house", to: "/dashboard", exact: true },
  // Also lit inside a site: its editor, analytics and inbox are separate pages
  { label: t("nav.sites"), icon: "i-lucide-layout-template", to: "/dashboard/site", active: route.path.startsWith("/dashboard/site") },
  { label: t("nav.roomPacks"), icon: "i-lucide-store", to: "/3d-room-packs" },
  { label: t("nav.earn"), icon: "i-lucide-hand-coins", to: "/dashboard/earn" },
  { label: t("nav.settings"), icon: "i-lucide-settings", to: "/dashboard/settings" },
]);

// Light / dark switch for the dashboard (light by default); the paper/ink
// surfaces have dark versions under this class (main.css)
useHead({ htmlAttrs: { class: "admin-theme" } });
const colorMode = useColorMode();
const theme = useDashboardTheme();
function toggleTheme() {
  const next = theme.value === "dark" ? "light" : "dark";
  theme.value = next;
  route.meta.colorMode = next;
  colorMode.value = next;
}

const supportLinks = computed<NavigationMenuItem[]>(() => [
  {
    label: theme.value === "dark" ? t("nav.lightMode") : t("nav.darkMode"),
    icon: theme.value === "dark" ? "i-lucide-sun" : "i-lucide-moon",
    onSelect: (event: Event) => { event.preventDefault(); toggleTheme(); },
  },
  { label: t("nav.help"), icon: "i-lucide-circle-help", onSelect: () => (helpOpen.value = true) },
  { label: t("nav.support"), icon: "i-lucide-message-circle", onSelect: () => (supportOpen.value = true) },
  { label: t("nav.feedback"), icon: "i-lucide-message-square-heart", to: "/dashboard/feedback" },
]);

const groups = computed(() => [
  {
    id: "links",
    label: t("nav.home"),
    items: navigationLinks.value as any,
  },
]);

</script>
