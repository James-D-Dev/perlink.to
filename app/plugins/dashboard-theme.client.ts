// The dashboard's and the superadmin's light/dark switches have the last word
// after every navigation. Color-mode forces each page's own meta after
// navigating, and on a navigation to the page already open ("Create a site"
// while on /dashboard, "Users" while on /superadmin/users) the route
// middleware that sets the switch's choice doesn't run, so the page turned
// light. Registered after color-mode's hook, this runs after it.
export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()
  const dashboardTheme = useDashboardTheme()
  const adminTheme = useAdminTheme()
  useRouter().afterEach((to) => {
    let wanted: 'dark' | 'light'
    if (to.path.startsWith('/superadmin')) wanted = adminTheme.value === 'light' ? 'light' : 'dark'
    else if (to.path.startsWith('/dashboard') && !to.path.startsWith('/dashboard/room')) wanted = dashboardTheme.value === 'dark' ? 'dark' : 'light'
    else return
    // Kept on the route too, so color-mode doesn't undo it on its next look
    to.meta.colorMode = wanted
    if (colorMode.value !== wanted) colorMode.value = wanted
  })
})
