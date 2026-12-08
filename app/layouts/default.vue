<template>
  <AppHeader />
  <!-- Arrived from a site's "Made with Perlink" badge: say so, offer its template -->
  <MarketingMkFromSite />
  <main>
    <slot />
  </main>
  <AppFooter />
  <HelpCenter />
  <!-- Google One Tap - only runs on client -->
  <AuthState v-slot="{ loggedIn }">
    <GoogleOneTap v-if="!loggedIn" />
  </AuthState>
</template>
