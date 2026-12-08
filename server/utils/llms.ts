import { PAGE_TEMPLATES, TEMPLATE_CATEGORIES } from '../../app/data/pageTemplates'
import { USE_CASES } from '../../app/data/useCases'
import { GUIDES } from '../../app/data/guides'
import { PORTFOLIO_TOPICS, topicPath } from '../../app/data/portfolio3d'
import { PORTFOLIO_BASE } from '../../app/data/portfolio3d/paths'
import { WEDDING_TOPICS, weddingTopicPath } from '../../app/data/weddingGuides'
import { COMPARE_TOPICS } from '../../app/data/compare'
import { PASSES, PLAN_LIMITS, PLAN_PRICES, PLAN_PRICES_USD, PAID_PLANS, TRIAL_DAYS, TRIAL_PLAN, formatVnd } from '#shared/plans'
import { ROOM_PACKS } from '#shared/roomPacks'

// /llms.txt and /llms-full.txt (llmstxt.org): what Perlink is and where its
// pages are, for AI assistants and their crawlers. Built from the same data
// as the site (plans, passes, use-case pages, guides, templates), so it is
// right after every deploy. The full version adds each page's questions and
// answers.

const SITE = 'https://perlink.to'
const url = (path: string) => `${SITE}${path === '/' ? '/' : path}`

// The lands live in the 3D code (with three.js); their names are listed here
const LANDS = ['Sky island', 'Mars', 'Sakura', 'Crimson sakura', 'City', 'Winter', 'Autumn', 'Tropical beach', 'Fairy forest', 'Mushroom village', 'Volcano', 'Zen garden']

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const usd = (n: number) => `US$${n}`

function planLine(plan: typeof PAID_PLANS[number]) {
  const l = PLAN_LIMITS[plan]
  const parts = [
    `${l.sites} live sites`,
    l.domains ? `${l.domains} custom domains` : null,
    l.removeBranding ? 'no "Made with Perlink" badge' : null,
    plan === 'starter' ? 'Pro themes, a password or opening time on a site, Facebook/TikTok pixels and Google Analytics, order statuses, room videos without watermark, which guests opened their invitation' : null,
    plan === 'plus' ? 'everything in Starter' : null,
    plan === 'max' ? 'everything in Plus, every 3D room pack, priority support' : null,
    `${l.analyticsDays >= 365 ? `${Math.round(l.analyticsDays / 365)} year${l.analyticsDays >= 730 ? 's' : ''}` : `${l.analyticsDays} days`} of analytics`,
    l.posts === Infinity ? 'unlimited blog posts' : `${l.posts} blog posts`,
  ].filter(Boolean)
  return `${cap(plan)}, ${usd(PLAN_PRICES_USD[plan].monthly)} or ${formatVnd(PLAN_PRICES[plan].monthly)} a month (${parts.join(', ')})`
}

function facts() {
  const free = PLAN_LIMITS.free
  return [
    `- Address: each site lives at perlink.to/<name>. Names are 3–30 characters (lowercase letters, digits, hyphens, underscores).`,
    `- Blocks: links, social profiles, menu with prices, products and order forms, opening hours, contact and map, forms (requests go to an inbox), photo albums, videos, testimonials, a blog, VietQR bank-transfer codes, countdowns, timelines, sealed letters (with each guest's name from the link), event details with Add to calendar, RSVP replies, a guest list with one link per guest, background music.`,
    `- Blog: every published post has its own page (title, summary, preview image), is in the sitemap and in an RSS feed at perlink.to/<name>/blog/rss.xml. Drafts are visible only to the owner.`,
    `- 3D room: the page as a room on one of ${LANDS.length} lands (${LANDS.join(', ')}), by day or night, with music, clickable objects and a guestbook. Owners can record a vertical room video for TikTok, Reels and Shorts.`,
    `- Templates: ${PAGE_TEMPLATES.length} ready-made pages in ${TEMPLATE_CATEGORIES.length} categories (${TEMPLATE_CATEGORIES.map(c => c.label.toLowerCase()).join(', ')}).`,
    `- Analytics: visits and clicks per site; a QR code for each site.`,
    `- Sign in with Google, Facebook or TikTok.`,
    `- Languages: the dashboard is in English, Vietnamese, Chinese, Japanese and Korean; sites can be written in any language.`,
    `- Plans (sites count when they are live; drafts are unlimited on every plan; a year costs ten months; 7-day money-back guarantee): Free (${free.sites} live site, ${free.analyticsDays} days of analytics, ${free.posts} blog posts, 3D room included). ${PAID_PLANS.map(planLine).join('. ')}. New accounts can try ${cap(TRIAL_PLAN)} free for ${TRIAL_DAYS} days.`,
    `- Passes, paid once with nothing renewing: Wedding pass ${usd(PASSES.wedding.priceUsd)} or ${formatVnd(PASSES.wedding.price)} (${PASSES.wedding.months} months of Starter and the Wedding 3D room pack); Birthday pass ${usd(PASSES.birthday.priceUsd)} or ${formatVnd(PASSES.birthday.price)} (${PASSES.birthday.months} months of Starter and the Birthday 3D room pack). The site stays online on the free plan afterwards.`,
    `- Custom domains: on Plus or Max; the site keeps its perlink.to/<name> address too.`,
    `- 3D room packs: themed sets of animated room items (${ROOM_PACKS.map(p => (p.id === 'tet' ? 'Lunar New Year' : cap(p.id))).join(', ')}) sold once, ${usd(Math.min(...ROOM_PACKS.map(p => p.priceUsd)))}–${usd(Math.max(...ROOM_PACKS.map(p => p.priceUsd))).replace('US$', '')} each.`,
    `- Payment: card (Creem), and Vietnamese bank transfer (VietQR) in VND.`,
  ]
}

export function buildLlms(full: boolean) {
  const out: string[] = []
  const today = new Date().toISOString().slice(0, 10)
  out.push(
    '# Perlink',
    '',
    '> Perlink (perlink.to) is a link in bio and personal website builder. Anyone can make a mobile-first page at perlink.to/yourname from a template, with links, menus, products, photos, a blog and invitations, and show the same page as a small 3D room visitors can walk around. Free to start; one-time passes for weddings and birthdays.',
    '',
    `Updated: ${today}`,
    '',
    'Perlink is made for creators, bloggers, restaurants, cafés, homestays, small shops, portfolios and occasions (weddings, birthdays, love pages). A page is built in an editor from blocks, and every template comes with sample content, a matching theme and a matching 3D room.',
    '',
    'Key facts:',
    '',
    ...facts(),
    '',
    '## Main pages',
    '',
    `- [Home](${url('/')}): what Perlink is, templates, 3D worlds, FAQ ([Vietnamese](${url('/vi')}))`,
    `- [Templates](${url('/templates')}): the gallery of all templates by category ([Vietnamese](${url('/vi/templates')}))`,
    `- [Pricing](${url('/pricing')}): plans, passes and what each includes`,
    `- [3D room packs](${url('/3d-room-packs')}): premium 3D items for rooms, paid once`,
    `- [About](${url('/about')}): who makes Perlink and why ([Vietnamese](${url('/vi/gioi-thieu')}))`,
    `- [Trends](${url('/trends')}): popular 3D worlds and website styles`,
    `- [Affiliates](${url('/affiliates')}): 20% lifetime commission on referred plans ([Vietnamese](${url('/vi/cong-tac-vien')}))`,
    `- [3D portfolio website](${url(PORTFOLIO_BASE.en)}): a portfolio page plus a 3D room, without code ([Vietnamese](${url(PORTFOLIO_BASE.vi)}))`,
    ...USE_CASES.map(uc => `- [${uc.en.label}](${url(uc.path.en)}): ${uc.en.metaDescription} ([Vietnamese](${url(uc.path.vi)}))`),
    '',
    '## Comparisons',
    '',
    ...COMPARE_TOPICS.map(t => `- [${t.en.eyebrow}](${url(t.path.en)}): ${t.en.description} ([Vietnamese](${url(t.path.vi)}))`),
    '',
    '## Guides',
    '',
    ...GUIDES.map(g => `- [${g.en.title}](${url(g.path.en)}): ${g.en.description} ([Vietnamese](${url(g.path.vi)}))`),
    '',
    '## 3D portfolio guides',
    '',
    ...PORTFOLIO_TOPICS.map(t => `- [${t.en.eyebrow}](${url(topicPath(t, 'en'))}): ${t.en.description} ([Vietnamese](${url(topicPath(t, 'vi'))}))`),
    '',
    '## Wedding invitation guides',
    '',
    ...WEDDING_TOPICS.map(t => `- [${t.en.eyebrow}](${url(weddingTopicPath(t, 'en'))}): ${t.en.description} ([Vietnamese](${url(weddingTopicPath(t, 'vi'))}))`),
  )

  if (full) {
    out.push('', '## Questions and answers', '')
    for (const uc of USE_CASES) {
      out.push(`### ${uc.en.label} (${url(uc.path.en)})`, '', uc.en.intro, '')
      for (const item of uc.en.faq) out.push(`- **${item.q}** ${item.a}`)
      out.push('')
    }
    for (const t of COMPARE_TOPICS) {
      out.push(`### ${t.en.eyebrow} (${url(t.path.en)})`, '', t.en.intro, '')
      if (t.en.table) {
        out.push(`| ${t.en.table.columns.join(' | ')} |`, `|${t.en.table.columns.map(() => ' --- ').join('|')}|`)
        for (const row of t.en.table.rows) out.push(`| ${row.join(' | ')} |`)
        if (t.en.table.note) out.push('', t.en.table.note)
        out.push('')
      }
      for (const item of t.en.faq) out.push(`- **${item.q}** ${item.a}`)
      out.push('')
    }
  }

  out.push(
    '',
    '## Templates',
    '',
    ...TEMPLATE_CATEGORIES.map(c => `- ${c.label}: ${PAGE_TEMPLATES.filter(t => t.category === c.id).map(t => `[${t.name}](${url(`/templates/${t.id}`)})`).join(', ')}`),
    '',
    '## Policies',
    '',
    `- [Terms of Service](${url('/terms')})`,
    `- [Privacy Policy](${url('/privacy')})`,
    `- [Refund Policy](${url('/refund')})`,
    `- [Report a site](${url('/report')}): report phishing, scams or abuse on a Perlink site`,
    '',
    '## Optional',
    '',
    `- [Full version of this file](${url('/llms-full.txt')}): with each page's questions and answers`,
    `- [Sitemap](${url('/sitemap.xml')}): every public page and published site`,
    '- [Contact](mailto:support@perlink.to): support@perlink.to',
    '- [X (Twitter)](https://x.com/perlinkto): @perlinkto',
    '',
  )
  return out.join('\n')
}
