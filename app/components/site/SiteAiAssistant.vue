<template>
  <!-- The editor's AI assistant: a glass button floating over the editor, and
       a sheet (on phones, docked to the bottom like a system sheet; on wide
       screens, a card at the bottom right) where they say what to change.
       Each change lands in the editor at once and can be undone.
       In <body>, like the editor's bottom bar on phones: the editor slides
       its tabs with transforms, which would trap fixed layers under that bar -->
  <Teleport to="body">
  <div v-if="enabled" class="contents">
    <Transition name="ai-fab">
      <button
        v-if="!open && !props.hidden && !overlayOpen"
        type="button"
        class="ai-fab group fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] lg:bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center rounded-full px-3.5 py-2.5 print:hidden"
        :class="compact && 'is-compact'"
        :aria-label="text.fab"
        @click="openPanel"
      >
        <span class="ai-halo" aria-hidden="true" />
        <svg class="ai-spark relative size-6" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
        <span class="ai-fab-label relative" :aria-hidden="compact"><span class="min-w-0 overflow-hidden"><span class="block whitespace-nowrap pl-2 pr-1.5 text-[15px] font-semibold tracking-tight text-ink">{{ text.fab }}</span></span></span>
      </button>
    </Transition>

    <!-- The sparkle, defined once -->
    <svg width="0" height="0" class="absolute" aria-hidden="true">
      <defs>
        <linearGradient id="ai-spark-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#4f8cff" />
          <stop offset="0.45" stop-color="#9b6bff" />
          <stop offset="0.75" stop-color="#ff5c8a" />
          <stop offset="1" stop-color="#ffb02e" />
        </linearGradient>
        <path id="ai-spark-shape" fill="url(#ai-spark-fill)" d="M12 1.5c.5 5.6 4.9 10 10.5 10.5-5.6.5-10 4.9-10.5 10.5C11.5 16.9 7.1 12.5 1.5 12 7.1 11.5 11.5 7.1 12 1.5Z" />
      </defs>
    </svg>

    <Transition name="ai-backdrop">
      <div v-if="open" class="fixed inset-0 z-[65] bg-black/25 lg:hidden" aria-hidden="true" @click="open = false" />
    </Transition>

    <Transition name="ai-panel">
      <section
        v-if="open"
        class="ai-sheet fixed inset-x-1.5 bottom-[calc(env(safe-area-inset-bottom)+0.375rem)] z-[70] flex h-[min(86dvh,760px)] flex-col overflow-hidden rounded-[36px] lg:inset-x-auto lg:bottom-5 lg:right-5 lg:h-[min(720px,calc(100dvh-6rem))] lg:w-[430px]"
        :style="dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined"
        role="dialog"
        :aria-label="text.title"
        @keydown.esc="open = false"
      >
        <!-- Grab handle (phones: drag down to close) and the top row -->
        <div
          class="shrink-0 touch-none select-none"
          @touchstart.passive="dragStart"
          @touchmove.passive="dragMove"
          @touchend="dragEnd"
        >
          <div class="flex justify-center pt-2.5 lg:hidden"><span class="h-[5px] w-10 rounded-full bg-ink-muted/35" /></div>
          <header class="flex items-center gap-3 px-4 pb-1 pt-2 lg:pt-4">
            <template v-if="items.length">
              <svg class="ai-spark size-7 shrink-0" :class="busy && 'is-busy'" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
              <div class="min-w-0 flex-1">
                <p class="text-[16px] font-semibold leading-tight tracking-tight text-ink">{{ text.title }}</p>
                <p class="truncate text-[12.5px] text-ink-muted">{{ busy ? text.working : `perlink.to/${props.username}` }}</p>
              </div>
              <button type="button" class="ai-round-btn" :title="text.reset" :aria-label="text.reset" :disabled="busy" @click="reset">
                <UIcon name="i-lucide-square-pen" class="size-[19px]" />
              </button>
            </template>
            <span v-else class="flex-1" />
            <button type="button" class="ai-round-btn" :aria-label="text.close" @click="open = false">
              <UIcon name="i-lucide-x" class="size-[22px]" />
            </button>
          </header>
        </div>

        <!-- Thread -->
        <div ref="scroller" class="ai-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">
          <!-- Nothing yet: the sparkle, a hello, and ideas to start from -->
          <div v-if="!items.length" class="flex min-h-full flex-col justify-center pb-4">
            <div class="flex flex-col items-center text-center">
              <svg class="ai-spark ai-spark-hero size-14" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
              <p class="mt-6 max-w-[19ch] text-[28px] font-medium leading-[1.2] tracking-tight text-ink sm:text-[30px]">{{ hello }}</p>
            </div>
            <div class="mt-8 flex flex-col items-start gap-2.5">
              <button
                v-for="(idea, n) in text.ideas"
                :key="idea"
                type="button"
                class="ai-suggestion"
                :style="{ animationDelay: `${120 + n * 60}ms` }"
                @click="send(idea)"
              >
                {{ idea }}
              </button>
            </div>
          </div>

          <template v-for="(item, i) in items" :key="i">
            <!-- Them -->
            <div v-if="item.kind === 'you'" class="flex justify-end">
              <p class="ai-you max-w-[82%] whitespace-pre-wrap rounded-[24px] rounded-br-[8px] px-4 py-2.5 text-[15.5px] leading-snug">{{ item.text }}</p>
            </div>

            <!-- A change, applied -->
            <div v-else-if="item.kind === 'edit'" class="flex gap-3">
              <svg class="ai-spark mt-1 size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
              <div class="min-w-0 flex-1">
                <p class="text-[15.5px] leading-relaxed text-ink">{{ item.text }}</p>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold" :class="item.undone ? 'bg-ink-muted/15 text-ink-muted' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'">
                    <UIcon :name="item.undone ? 'i-lucide-undo-2' : 'i-lucide-check'" class="size-3.5" />
                    {{ item.undone ? text.undone : text.applied }}
                  </span>
                  <button v-if="!item.undone && i === lastEditIndex" type="button" class="ai-pill-btn" @click="undo(i)">
                    <UIcon name="i-lucide-undo-2" class="size-4" />
                    {{ text.undo }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Questions -->
            <div v-else-if="item.kind === 'ask'" class="flex gap-3">
              <svg class="ai-spark mt-1 size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
              <div class="min-w-0 flex-1 space-y-3">
                <p v-if="item.text" class="text-[15.5px] leading-relaxed text-ink">{{ item.text }}</p>
                <div v-if="i === items.length - 1 && !busy" class="ai-card space-y-3.5 rounded-[24px] p-4">
                  <div v-for="q in item.questions" :key="q.id" class="space-y-2">
                    <p class="text-[14.5px] font-medium text-ink">{{ q.question }}</p>
                    <div v-if="q.options?.length" class="flex flex-wrap gap-1.5">
                      <button
                        v-for="option in q.options"
                        :key="option"
                        type="button"
                        class="ai-option"
                        :class="picked(q.id, option) && 'is-on'"
                        @click="pick(q, option)"
                      >
                        {{ option }}
                      </button>
                    </div>
                    <input v-model="answers[q.id]" type="text" class="ai-field" :placeholder="q.placeholder || text.answer">
                  </div>
                  <div class="flex justify-end gap-2 pt-1">
                    <button type="button" class="ai-pill-btn" @click="sendAnswers(true)">{{ text.skip }}</button>
                    <button type="button" class="ai-send-pill" @click="sendAnswers(false)">{{ text.send }}</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Words from the assistant -->
            <div v-else-if="item.kind === 'ai'" class="flex gap-3">
              <svg class="ai-spark mt-1 size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
              <p class="min-w-0 flex-1 whitespace-pre-wrap text-[15.5px] leading-relaxed text-ink">{{ item.text }}</p>
            </div>

            <!-- Something went wrong -->
            <div v-else-if="item.kind === 'error'" class="flex items-start gap-2 rounded-[20px] bg-red-500/10 px-3.5 py-2.5 text-[14px] text-red-700 dark:text-red-300">
              <UIcon name="i-lucide-circle-alert" class="mt-0.5 size-4 shrink-0" />
              <span class="min-w-0 flex-1">{{ item.text }}</span>
              <button v-if="item.retry && i === items.length - 1 && !busy" type="button" class="shrink-0 font-semibold underline underline-offset-2" @click="retry">{{ text.retry }}</button>
            </div>
          </template>

          <!-- Working -->
          <div v-if="busy" class="flex items-center gap-3">
            <svg class="ai-spark is-busy size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#ai-spark-shape" /></svg>
            <span class="ai-shimmer text-[15px] font-medium">{{ text.working }}</span>
          </div>
        </div>

        <!-- Composer: the site it works on, then the words -->
        <footer class="ai-dock shrink-0 px-3 pb-3 pt-2">
          <form class="ai-composer rounded-[30px] p-2.5" @submit.prevent="send()">
            <div class="mb-1 flex">
              <span class="ai-context inline-flex max-w-[75%] items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-[14px] text-ink">
                <UIcon name="i-lucide-globe" class="size-[18px] shrink-0 text-sky-500" />
                <span class="truncate">perlink.to/{{ props.username }}</span>
              </span>
            </div>
            <div class="flex items-end gap-2 pl-2">
              <textarea
                ref="input"
                v-model="draft"
                rows="1"
                maxlength="2000"
                class="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-snug text-ink outline-none placeholder:text-ink-muted"
                :placeholder="text.placeholder"
                @input="grow"
                @keydown.enter.exact="onEnter"
              />
              <button
                type="submit"
                class="ai-send flex size-11 shrink-0 items-center justify-center rounded-full transition"
                :disabled="busy || !draft.trim()"
                :aria-label="text.send"
              >
                <UIcon name="i-lucide-send-horizontal" class="size-5" />
              </button>
            </div>
          </form>
          <p class="mt-2 text-center text-[11px] text-ink-muted dark:text-white/70">{{ text.note }}</p>
        </footer>
      </section>
    </Transition>
  </div>
  </Teleport>
</template>

<script setup lang="ts">
import { toAppLanguage, type AppLanguage } from '#shared/language'
import type { BioBlock } from '~/types/bio'

export interface AiSiteState { title: string; bio: string; blocks: BioBlock[] }
interface Question { id: string; question: string; options?: string[]; multiple?: boolean; placeholder?: string }
type Item =
  | { kind: 'you'; text: string }
  | { kind: 'ai'; text: string }
  | { kind: 'edit'; text: string; before: AiSiteState; undone?: boolean }
  | { kind: 'ask'; text: string; questions: Question[] }
  | { kind: 'error'; text: string; retry?: boolean }

const props = defineProps<{ username: string; site: AiSiteState; hidden?: boolean }>()
const emit = defineEmits<{ apply: [site: AiSiteState] }>()

const { locale } = useI18n()
const lang = computed<AppLanguage>(() => toAppLanguage(locale.value))

const TEXT: Record<AppLanguage, {
  fab: string; title: string; subtitle: string; hello: string; helloName: (name: string) => string; helloText: string; ideas: string[]; placeholder: string
  working: string; applied: string; undone: string; undo: string; send: string; skip: string; answer: string; retry: string
  reset: string; close: string; note: string
  errors: { failed: string; refused: string; blocked: string; limit: string; turns: string }
}> = {
  vi: {
    fab: 'Nhờ AI sửa trang', title: 'Trợ lý AI', subtitle: 'Nói điều bạn muốn, AI sửa trang giúp bạn',
    hello: 'Bạn muốn sửa gì trên trang?', helloName: name => `Bạn muốn sửa gì trên trang, ${name}?`, helloText: 'AI đọc trang của bạn và sửa ngay trong trình chỉnh sửa. Bạn hoàn tác được mọi lúc.',
    ideas: ['Viết lại phần giới thiệu hay hơn', 'Thêm form liên hệ', 'Sắp xếp lại các phần cho hợp lý', 'Dịch trang sang tiếng Anh'],
    placeholder: 'Ví dụ: thêm giờ mở cửa 8h–22h…', working: 'Đang sửa trang…', applied: 'Đã sửa trang', undone: 'Đã hoàn tác',
    undo: 'Hoàn tác', send: 'Gửi', skip: 'Bỏ qua', answer: 'Câu trả lời của bạn', retry: 'Thử lại', reset: 'Cuộc trò chuyện mới', close: 'Đóng',
    note: 'AI có thể nhầm. Hãy xem lại trang trước khi xuất bản.',
    errors: { failed: 'AI chưa sửa được lần này.', refused: 'AI không thể giúp yêu cầu này.', blocked: 'Nội dung này không được phép trên Perlink.', limit: 'Hôm nay bạn đã dùng hết lượt nhờ AI. Mai quay lại nhé, hoặc nâng cấp gói để có thêm lượt.', turns: 'Cuộc trò chuyện đã dài, hãy bắt đầu cuộc mới.' },
  },
  en: {
    fab: 'Ask AI to edit', title: 'AI assistant', subtitle: 'Say what you want, AI edits your site',
    hello: 'What should we change on your site?', helloName: name => `What should we change, ${name}?`, helloText: 'AI reads your site and edits it right in the editor. You can undo anytime.',
    ideas: ['Rewrite my intro to sound better', 'Add a contact form', 'Reorder the sections sensibly', 'Translate the site into Vietnamese'],
    placeholder: 'e.g. add opening hours 8am–10pm…', working: 'Editing your site…', applied: 'Site updated', undone: 'Undone',
    undo: 'Undo', send: 'Send', skip: 'Skip', answer: 'Your answer', retry: 'Try again', reset: 'New chat', close: 'Close',
    note: 'AI can make mistakes. Check your site before publishing.',
    errors: { failed: 'AI couldn’t make that change this time.', refused: 'AI can’t help with this request.', blocked: 'This content isn’t allowed on Perlink.', limit: 'You’ve used today’s AI requests. Come back tomorrow, or upgrade for more.', turns: 'This chat is long; start a new one.' },
  },
  zh: {
    fab: '让 AI 修改页面', title: 'AI 助手', subtitle: '说出你的想法，AI 帮你修改页面',
    hello: '想在页面上改什么？', helloName: name => `${name}，想改点什么？`, helloText: 'AI 会读取你的页面并直接在编辑器中修改，随时可以撤销。',
    ideas: ['把简介改写得更好', '添加联系表单', '合理调整各部分顺序', '把页面翻译成英文'],
    placeholder: '例如：添加营业时间 8:00–22:00…', working: '正在修改页面…', applied: '页面已修改', undone: '已撤销',
    undo: '撤销', send: '发送', skip: '跳过', answer: '你的回答', retry: '重试', reset: '新对话', close: '关闭',
    note: 'AI 可能出错，发布前请检查页面。',
    errors: { failed: 'AI 这次没能完成修改。', refused: 'AI 无法协助此请求。', blocked: 'Perlink 不允许此内容。', limit: '今天的 AI 次数已用完。明天再来，或升级套餐获取更多次数。', turns: '对话太长了，请开始新对话。' },
  },
  ja: {
    fab: 'AIに編集を頼む', title: 'AIアシスタント', subtitle: 'やりたいことを伝えると、AIがページを編集します',
    hello: 'ページの何を変えますか？', helloName: name => `${name}さん、何を変えますか？`, helloText: 'AIがページを読み取り、エディタ上で直接編集します。いつでも元に戻せます。',
    ideas: ['自己紹介をもっと魅力的に', 'お問い合わせフォームを追加', 'セクションの順番を整える', 'ページを英語に翻訳'],
    placeholder: '例：営業時間 8:00〜22:00 を追加…', working: 'ページを編集中…', applied: 'ページを更新しました', undone: '元に戻しました',
    undo: '元に戻す', send: '送信', skip: 'スキップ', answer: '回答', retry: 'もう一度', reset: '新しいチャット', close: '閉じる',
    note: 'AIは間違えることがあります。公開前にページを確認してください。',
    errors: { failed: '今回は編集できませんでした。', refused: 'このリクエストには対応できません。', blocked: 'この内容はPerlinkでは許可されていません。', limit: '今日のAI利用回数を使い切りました。明日またどうぞ。プランのアップグレードで回数が増えます。', turns: 'チャットが長くなりました。新しいチャットを始めてください。' },
  },
  ko: {
    fab: 'AI에게 수정 요청', title: 'AI 어시스턴트', subtitle: '원하는 것을 말하면 AI가 페이지를 수정해요',
    hello: '페이지에서 무엇을 바꿀까요?', helloName: name => `${name}님, 무엇을 바꿀까요?`, helloText: 'AI가 페이지를 읽고 에디터에서 바로 수정해요. 언제든 되돌릴 수 있어요.',
    ideas: ['소개글을 더 매력적으로', '문의 폼 추가', '섹션 순서 정리', '페이지를 영어로 번역'],
    placeholder: '예: 영업시간 8:00–22:00 추가…', working: '페이지 수정 중…', applied: '페이지를 수정했어요', undone: '되돌렸어요',
    undo: '되돌리기', send: '보내기', skip: '건너뛰기', answer: '답변', retry: '다시 시도', reset: '새 대화', close: '닫기',
    note: 'AI는 실수할 수 있어요. 게시 전에 페이지를 확인하세요.',
    errors: { failed: '이번에는 수정하지 못했어요.', refused: '이 요청은 도와드릴 수 없어요.', blocked: '이 콘텐츠는 Perlink에서 허용되지 않아요.', limit: '오늘 AI 사용 횟수를 다 썼어요. 내일 다시 오거나 플랜을 업그레이드하세요.', turns: '대화가 길어졌어요. 새 대화를 시작하세요.' },
  },
}
const text = computed(() => TEXT[lang.value])

// "What should we change, Kim?": their first name when the account has one
const { user: sessionUser } = useUserSession()
const firstName = computed(() => {
  const name = String((sessionUser.value as { name?: string | null } | null)?.name ?? '').trim()
  if (!name) return ''
  const parts = name.split(/\s+/)
  // Vietnamese names end with the given name
  return lang.value === 'vi' ? parts.at(-1)! : parts[0]!
})
const hello = computed(() => (firstName.value ? text.value.helloName(firstName.value) : text.value.hello))

// Phones: drag the sheet down by its handle to close it
const dragY = ref(0)
let dragFrom: number | null = null
function dragStart(event: TouchEvent) { dragFrom = event.touches[0]?.clientY ?? null }
function dragMove(event: TouchEvent) {
  if (dragFrom === null) return
  dragY.value = Math.max(0, (event.touches[0]?.clientY ?? dragFrom) - dragFrom)
}
function dragEnd() {
  if (dragY.value > 110) open.value = false
  dragY.value = 0
  dragFrom = null
}

const enabled = ref(false)
const open = ref(false)
const busy = ref(false)
const draft = ref('')
const items = ref<Item[]>([])
const chatId = ref<string | null>(null)
const answers = reactive<Record<string, string>>({})
const lastRequest = ref<{ text?: string; answers?: Record<string, string> } | null>(null)
const scroller = ref<HTMLElement | null>(null)
const input = ref<HTMLTextAreaElement | null>(null)

const lastEditIndex = computed(() => {
  for (let i = items.value.length - 1; i >= 0; i--) if (items.value[i]!.kind === 'edit') return i
  return -1
})

// Another sheet open (the menu drawer on phones, a modal): the button steps
// aside, as those layers carry no z-index to sit above it
const overlayOpen = ref(false)
let overlayWatch: MutationObserver | null = null
onMounted(() => {
  const check = () => { overlayOpen.value = !!document.querySelector('[role="dialog"][data-state="open"]') }
  overlayWatch = new MutationObserver(check)
  overlayWatch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] })
  check()
})
onBeforeUnmount(() => overlayWatch?.disconnect())

// Scrolling down, the button shrinks to its sparkle (like iOS tab bars);
// scrolling up, or back at the top, it opens again. The editor scrolls inside
// its panels, so every scroll on the page is heard
const compact = ref(false)
const lastTop = new WeakMap<EventTarget, number>()
// How far they've gone one way since the last turn: the state changes only
// after 24px in one direction, so momentum and small wobbles don't flicker it
let travel = 0
function onScroll(event: Event) {
  const target = event.target === document ? document.scrollingElement : event.target as Element | null
  if (!target || !(target instanceof Element) || target.closest('.ai-sheet')) return
  const top = target.scrollTop
  const before = lastTop.get(target) ?? top
  lastTop.set(target, top)
  const delta = top - before
  if (top < 24) {
    compact.value = false
    travel = 0
    return
  }
  travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta
  if (travel > 24) compact.value = true
  else if (travel < -24) compact.value = false
}
onMounted(() => document.addEventListener('scroll', onScroll, { capture: true, passive: true }))
onBeforeUnmount(() => document.removeEventListener('scroll', onScroll, { capture: true }))

onMounted(async () => {
  try {
    const status = await $fetch<{ enabled: boolean }>('/api/ai-site/status')
    enabled.value = !!status.enabled
  } catch {}
})

const snapshot = (): AiSiteState => JSON.parse(JSON.stringify({ title: props.site.title, bio: props.site.bio, blocks: props.site.blocks }))

function openPanel() {
  open.value = true
  useAnalytics().track('ai_edit_open', { site: props.username })
}

function grow() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 128)}px`
}

function onEnter(event: KeyboardEvent) {
  // Typing with an IME (Vietnamese, Japanese...): Enter picks the word
  if (event.isComposing) return
  event.preventDefault()
  send()
}

const scrollDown = () => nextTick(() => scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: 'smooth' }))

function send(words?: string) {
  const value = (words ?? draft.value).trim()
  if (!value || busy.value) return
  draft.value = ''
  nextTick(grow)
  items.value.push({ kind: 'you', text: value })
  useAnalytics().track('ai_edit_sent', { site: props.username, idea: !!words })
  run({ text: value })
}

const picked = (id: string, option: string) => (answers[id] ?? '').split(', ').includes(option)
function pick(q: Question, option: string) {
  if (!q.multiple) {
    answers[q.id] = picked(q.id, option) ? '' : option
    return
  }
  const list = (answers[q.id] ?? '').split(', ').filter(Boolean)
  answers[q.id] = (list.includes(option) ? list.filter(o => o !== option) : [...list, option]).join(', ')
}

function sendAnswers(skip: boolean) {
  const given = skip ? {} : Object.fromEntries(Object.entries(answers).filter(([, v]) => v?.trim()))
  const shown = Object.values(given).join(' · ')
  items.value.push({ kind: 'you', text: shown || text.value.skip })
  for (const key of Object.keys(answers)) delete answers[key]
  run({ answers: given })
}

function retry() {
  if (!lastRequest.value) return
  items.value.pop()
  run(lastRequest.value)
}

async function run(request: { text?: string; answers?: Record<string, string> }) {
  lastRequest.value = request
  busy.value = true
  scrollDown()
  const before = snapshot()
  try {
    const res = await fetch('/api/ai-site/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: chatId.value ?? undefined, username: props.username, lang: lang.value, site: before, ...request }),
    })
    if (!res.ok || !res.body) throw new Error(String(res.status))
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    let result: any = null
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.trim()) continue
        const message = JSON.parse(line)
        if (message.type === 'chat') chatId.value = message.chatId
        else if (message.type !== 'ping') result = message
      }
    }
    if (buffer.trim()) result = JSON.parse(buffer)
    handle(result, before)
  } catch {
    items.value.push({ kind: 'error', text: text.value.errors.failed, retry: true })
  } finally {
    busy.value = false
    scrollDown()
  }
}

function handle(result: any, before: AiSiteState) {
  if (result?.type === 'edit') {
    emit('apply', result.site)
    items.value.push({ kind: 'edit', text: result.summary || text.value.applied, before })
    useAnalytics().track('ai_edit_applied', { site: props.username })
  } else if (result?.type === 'ask') {
    items.value.push({ kind: 'ask', text: result.ask.message, questions: result.ask.questions })
  } else if (result?.type === 'message') {
    items.value.push({ kind: 'ai', text: String(result.text).replace(/\*\*(.+?)\*\*/g, '$1') })
  } else {
    const code = result?.code as keyof typeof text.value.errors | undefined
    const turns = code === 'limit' && result?.text === 'turns'
    items.value.push({ kind: 'error', text: turns ? text.value.errors.turns : text.value.errors[code ?? 'failed'] ?? text.value.errors.failed, retry: code === 'failed' })
    if (turns) chatId.value = null
  }
}

function undo(index: number) {
  const item = items.value[index]
  if (item?.kind !== 'edit') return
  emit('apply', item.before)
  item.undone = true
  useAnalytics().track('ai_edit_undo', { site: props.username })
}

function reset() {
  items.value = []
  chatId.value = null
  lastRequest.value = null
  for (const key of Object.keys(answers)) delete answers[key]
}

// Another site in the same editor: a fresh conversation
watch(() => props.username, reset)
</script>

<style scoped>
/* The button: liquid glass, with a coloured glow breathing under it */
.ai-fab {
  background: linear-gradient(160deg, rgb(255 255 255 / 0.8), rgb(255 255 255 / 0.55));
  -webkit-backdrop-filter: blur(30px) saturate(190%);
  backdrop-filter: blur(30px) saturate(190%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.95), inset 0 0 0 1px rgb(255 255 255 / 0.55), 0 18px 40px -14px rgb(15 23 42 / 0.4), 0 2px 8px rgb(15 23 42 / 0.08);
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.dark .ai-fab {
  background: linear-gradient(160deg, rgb(48 48 56 / 0.82), rgb(28 28 34 / 0.66));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14), inset 0 0 0 1px rgb(255 255 255 / 0.08), 0 18px 40px -14px rgb(0 0 0 / 0.7);
}
.ai-fab:hover { transform: translateY(-2px) scale(1.03); }
/* Shrinking to the sparkle: the label folds to exactly its own width (a grid
   column going 1fr -> 0fr), on iOS's smooth curve, no bounce */
.ai-fab { transition: transform 0.45s cubic-bezier(0.32, 0.72, 0, 1); }
.ai-fab-label {
  display: grid;
  grid-template-columns: 1fr;
  opacity: 1;
  transition: grid-template-columns 0.45s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.3s ease;
}
.ai-fab.is-compact { transform: scale(0.92); }
.ai-fab.is-compact:hover { transform: scale(0.96); }
.ai-fab.is-compact .ai-fab-label { grid-template-columns: 0fr; opacity: 0; }
.ai-fab:active { transform: scale(0.96); }
.ai-halo {
  position: absolute;
  inset: -6px;
  z-index: -1;
  border-radius: 9999px;
  background: conic-gradient(from 0deg, #4f8cff, #9b6bff, #ff5c8a, #ffb02e, #4f8cff);
  filter: blur(14px);
  opacity: 0.45;
  animation: ai-breathe 3.2s ease-in-out infinite;
}

/* The sheet: the surface, with blue light rising from the bottom behind the composer */
.ai-sheet {
  color: var(--ui-text);
  background:
    radial-gradient(120% 55% at 50% 112%, rgb(59 130 246 / 0.55), rgb(99 102 241 / 0.18) 45%, transparent 70%),
    linear-gradient(to bottom, #ffffff, #f6f7fb);
  box-shadow: 0 -2px 0 rgb(255 255 255 / 0.6) inset, 0 30px 80px -20px rgb(15 23 42 / 0.45), 0 0 0 1px rgb(15 23 42 / 0.06);
  transition: transform 0.25s ease;
}
.dark .ai-sheet {
  background:
    radial-gradient(120% 55% at 50% 112%, rgb(37 99 235 / 0.95), rgb(30 64 175 / 0.45) 42%, transparent 72%),
    linear-gradient(to bottom, #202124, #1b1c20);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.08), 0 30px 80px -20px rgb(0 0 0 / 0.8), 0 0 0 1px rgb(255 255 255 / 0.06);
}

/* The sparkle */
.ai-spark { filter: drop-shadow(0 2px 6px rgb(155 107 255 / 0.35)); }
.ai-spark-hero { animation: ai-float 5s ease-in-out infinite; }
.ai-spark.is-busy { animation: ai-pulse 1.1s ease-in-out infinite; }

.ai-round-btn {
  display: flex;
  height: 44px;
  width: 44px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.14);
  transition: background 0.2s, transform 0.2s;
}
.ai-round-btn:hover { background: rgb(120 120 128 / 0.22); }
.ai-round-btn:active { transform: scale(0.92); }
.dark .ai-round-btn { background: rgb(255 255 255 / 0.1); }

/* Ideas: big soft pills, one per line, rising in one after another */
.ai-suggestion {
  border-radius: 9999px;
  padding: 12px 20px;
  font-size: 16px;
  text-align: left;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.12);
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s;
  animation: ai-rise 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
}
.ai-suggestion:hover { background: rgb(120 120 128 / 0.2); }
.ai-suggestion:active { transform: scale(0.97); }
.dark .ai-suggestion { background: rgb(255 255 255 / 0.1); }
.dark .ai-suggestion:hover { background: rgb(255 255 255 / 0.16); }

.ai-option {
  border-radius: 9999px;
  padding: 7px 13px;
  font-size: 13.5px;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.12);
  transition: background 0.2s;
}
.ai-option.is-on { color: white; background: linear-gradient(135deg, #3b82f6, #6366f1); }
.dark .ai-option { background: rgb(255 255 255 / 0.1); }

.ai-you { color: white; background: linear-gradient(135deg, #3b82f6, #6366f1); box-shadow: 0 8px 18px -10px rgb(59 130 246 / 0.8); }
.ai-card { background: rgb(120 120 128 / 0.08); box-shadow: inset 0 0 0 1px rgb(120 120 128 / 0.14); }
.dark .ai-card { background: rgb(255 255 255 / 0.05); box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08); }

.ai-field {
  width: 100%;
  border-radius: 14px;
  padding: 9px 12px;
  font-size: 15px;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.1);
  outline: none;
  transition: box-shadow 0.2s;
}
.ai-field:focus { box-shadow: 0 0 0 2px rgb(59 130 246 / 0.55); }

.ai-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 9999px;
  padding: 6px 13px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.14);
  transition: background 0.2s, transform 0.2s;
}
.ai-pill-btn:hover { background: rgb(120 120 128 / 0.22); }
.ai-pill-btn:active { transform: scale(0.95); }
.ai-send-pill { border-radius: 9999px; padding: 7px 16px; font-size: 14px; font-weight: 600; color: white; background: linear-gradient(135deg, #3b82f6, #6366f1); }

/* The composer: a solid card sitting in the blue light */
.ai-composer {
  background: #ffffff;
  box-shadow: 0 10px 30px -12px rgb(30 64 175 / 0.45), 0 0 0 1px rgb(15 23 42 / 0.06);
}
.dark .ai-composer { background: #1f1f23; box-shadow: 0 12px 30px -12px rgb(0 0 0 / 0.6), 0 0 0 1px rgb(255 255 255 / 0.06); }
.ai-context { background: rgb(120 120 128 / 0.1); }
.dark .ai-context { background: rgb(255 255 255 / 0.08); }
.ai-send { color: white; background: linear-gradient(135deg, #3b82f6, #6366f1); box-shadow: 0 6px 14px -6px rgb(59 130 246 / 0.9); }
.ai-send:disabled { color: var(--ui-text-muted); background: rgb(120 120 128 / 0.14); box-shadow: none; }
.ai-send:not(:disabled):active { transform: scale(0.9); }

/* The thread fades out under the header */
.ai-scroll {
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 16px, black calc(100% - 10px), transparent);
  mask-image: linear-gradient(to bottom, transparent, black 16px, black calc(100% - 10px), transparent);
  scrollbar-width: none;
}

.ai-shimmer {
  background: linear-gradient(90deg, var(--ui-text-muted) 0%, var(--ui-text-highlighted) 45%, #9b6bff 50%, var(--ui-text-highlighted) 55%, var(--ui-text-muted) 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ai-sweep 2s linear infinite;
}

/* Springs in and out */
.ai-panel-enter-active { transition: opacity 0.25s ease, transform 0.55s cubic-bezier(0.32, 1.25, 0.5, 1); }
.ai-panel-leave-active { transition: opacity 0.2s ease, transform 0.28s ease-in; }
.ai-panel-enter-from,
.ai-panel-leave-to { opacity: 0; transform: translateY(60%); }
@media (min-width: 1024px) {
  .ai-panel-enter-from,
  .ai-panel-leave-to { transform: translateY(24px) scale(0.94); }
}
.ai-backdrop-enter-active,
.ai-backdrop-leave-active { transition: opacity 0.3s; }
.ai-backdrop-enter-from,
.ai-backdrop-leave-to { opacity: 0; }
.ai-fab-enter-active { transition: opacity 0.3s, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
.ai-fab-leave-active { transition: opacity 0.15s, transform 0.15s; }
.ai-fab-enter-from,
.ai-fab-leave-to { opacity: 0; transform: translateY(16px) scale(0.85); }

@keyframes ai-breathe { 0%, 100% { opacity: 0.35; transform: scale(0.96); } 50% { opacity: 0.6; transform: scale(1.04); } }
@keyframes ai-float { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-4px) rotate(8deg); } }
@keyframes ai-pulse { 0%, 100% { transform: scale(0.85) rotate(0deg); opacity: 0.7; } 50% { transform: scale(1.1) rotate(45deg); opacity: 1; } }
@keyframes ai-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes ai-sweep { from { background-position: 100% 0; } to { background-position: -150% 0; } }

@media (prefers-reduced-motion: reduce) {
  .ai-halo, .ai-spark-hero, .ai-spark.is-busy, .ai-shimmer, .ai-suggestion { animation: none; }
}
</style>
