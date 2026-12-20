<template>
  <!-- The editor's AI assistant: a glass button floating over the editor, and
       a glass panel where they say what to change. Each change is applied to
       the editor at once and can be undone -->
  <!-- In <body>, like the editor's bottom bar on phones: the editor slides
       its tabs with transforms, which would trap fixed layers under that bar -->
  <Teleport to="body">
  <div v-if="enabled" class="contents">
    <Transition name="ai-fab">
      <button
        v-if="!open && !props.hidden"
        type="button"
        class="ai-fab group fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] lg:bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2.5 rounded-full py-2 pl-2 pr-5 print:hidden"
        @click="openPanel"
      >
        <span class="ai-halo" aria-hidden="true" />
        <span class="ai-orb size-8" aria-hidden="true"><span /></span>
        <span class="relative text-[15px] font-semibold tracking-tight text-ink">{{ text.fab }}</span>
      </button>
    </Transition>

    <Transition name="ai-panel">
      <section
        v-if="open"
        class="ai-glass fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-[70] flex h-[min(82dvh,720px)] flex-col overflow-hidden rounded-[34px] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[420px] sm:h-[min(700px,calc(100dvh-6rem))]"
        role="dialog"
        :aria-label="text.title"
        @keydown.esc="open = false"
      >
        <!-- Header -->
        <header class="flex shrink-0 items-center gap-3 px-4 pb-2 pt-4">
          <span class="ai-orb size-9 shrink-0" :class="busy && 'is-busy'" aria-hidden="true"><span /></span>
          <div class="min-w-0 flex-1">
            <p class="text-[17px] font-semibold leading-tight tracking-tight text-ink">{{ text.title }}</p>
            <p class="truncate text-[13px] text-ink-muted">{{ busy ? text.working : text.subtitle }}</p>
          </div>
          <button v-if="items.length" type="button" class="ai-chip-btn" :title="text.reset" :aria-label="text.reset" :disabled="busy" @click="reset">
            <UIcon name="i-lucide-square-pen" class="size-[18px]" />
          </button>
          <button type="button" class="ai-chip-btn" :aria-label="text.close" @click="open = false">
            <UIcon name="i-lucide-x" class="size-[18px]" />
          </button>
        </header>

        <!-- Thread -->
        <div ref="scroller" class="ai-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          <!-- Nothing yet: a hello and ideas to start from -->
          <div v-if="!items.length" class="flex h-full flex-col items-center justify-center gap-5 pb-6 text-center">
            <span class="ai-orb size-16" aria-hidden="true"><span /></span>
            <div>
              <p class="text-[22px] font-semibold tracking-tight text-ink">{{ text.hello }}</p>
              <p class="mx-auto mt-1 max-w-72 text-[14px] text-ink-muted">{{ text.helloText }}</p>
            </div>
            <div class="flex flex-wrap justify-center gap-2">
              <button v-for="idea in text.ideas" :key="idea" type="button" class="ai-suggestion" @click="send(idea)">{{ idea }}</button>
            </div>
          </div>

          <template v-for="(item, i) in items" :key="i">
            <!-- Them -->
            <div v-if="item.kind === 'you'" class="flex justify-end">
              <p class="ai-you max-w-[82%] whitespace-pre-wrap rounded-[22px] rounded-br-[8px] px-4 py-2.5 text-[15px] leading-snug">{{ item.text }}</p>
            </div>

            <!-- A change, applied -->
            <div v-else-if="item.kind === 'edit'" class="ai-card rounded-[24px] p-3.5">
              <div class="flex items-start gap-2.5">
                <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full" :class="item.undone ? 'bg-ink-muted/20 text-ink-muted' : 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-sm'">
                  <UIcon :name="item.undone ? 'i-lucide-undo-2' : 'i-lucide-check'" class="size-3.5" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="text-[13px] font-semibold uppercase tracking-wide" :class="item.undone ? 'text-ink-muted' : 'text-emerald-600 dark:text-emerald-400'">{{ item.undone ? text.undone : text.applied }}</p>
                  <p class="mt-0.5 text-[15px] leading-snug text-ink">{{ item.text }}</p>
                </div>
              </div>
              <div v-if="!item.undone && i === lastEditIndex" class="mt-3 flex justify-end">
                <button type="button" class="ai-pill-btn" @click="undo(i)">
                  <UIcon name="i-lucide-undo-2" class="size-4" />
                  {{ text.undo }}
                </button>
              </div>
            </div>

            <!-- Questions -->
            <div v-else-if="item.kind === 'ask'" class="space-y-2">
              <p v-if="item.text" class="ai-bubble max-w-[88%] rounded-[22px] rounded-bl-[8px] px-4 py-2.5 text-[15px] leading-snug text-ink">{{ item.text }}</p>
              <div v-if="i === items.length - 1 && !busy" class="ai-card space-y-3 rounded-[24px] p-3.5">
                <div v-for="q in item.questions" :key="q.id" class="space-y-1.5">
                  <p class="text-[14px] font-medium text-ink">{{ q.question }}</p>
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

            <!-- Words from the assistant -->
            <div v-else-if="item.kind === 'ai'" class="flex">
              <p class="ai-bubble max-w-[88%] whitespace-pre-wrap rounded-[22px] rounded-bl-[8px] px-4 py-2.5 text-[15px] leading-snug text-ink">{{ item.text }}</p>
            </div>

            <!-- Something went wrong -->
            <div v-else-if="item.kind === 'error'" class="flex items-start gap-2 rounded-[20px] bg-red-500/10 px-3.5 py-2.5 text-[14px] text-red-700 dark:text-red-300">
              <UIcon name="i-lucide-circle-alert" class="mt-0.5 size-4 shrink-0" />
              <span class="min-w-0 flex-1">{{ item.text }}</span>
              <button v-if="item.retry && i === items.length - 1 && !busy" type="button" class="shrink-0 font-semibold underline underline-offset-2" @click="retry">{{ text.retry }}</button>
            </div>
          </template>

          <!-- Working -->
          <div v-if="busy" class="flex items-center gap-2.5 pl-1">
            <span class="ai-dots" aria-hidden="true"><i /><i /><i /></span>
            <span class="ai-shimmer text-[14px] font-medium">{{ text.working }}</span>
          </div>
        </div>

        <!-- Composer -->
        <footer class="shrink-0 px-3 pb-3 pt-1">
          <form class="ai-composer flex items-end gap-2 rounded-[26px] py-1.5 pl-4 pr-1.5" @submit.prevent="send()">
            <textarea
              ref="input"
              v-model="draft"
              rows="1"
              maxlength="2000"
              class="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-snug text-ink outline-none placeholder:text-ink-muted"
              :placeholder="text.placeholder"
              @input="grow"
              @keydown.enter.exact="onEnter"
            />
            <button
              type="submit"
              class="ai-send flex size-9 shrink-0 items-center justify-center rounded-full text-white transition"
              :disabled="busy || !draft.trim()"
              :aria-label="text.send"
            >
              <UIcon name="i-lucide-arrow-up" class="size-5" />
            </button>
          </form>
          <p class="mt-1.5 text-center text-[11px] text-ink-muted">{{ text.note }}</p>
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
  fab: string; title: string; subtitle: string; hello: string; helloText: string; ideas: string[]; placeholder: string
  working: string; applied: string; undone: string; undo: string; send: string; skip: string; answer: string; retry: string
  reset: string; close: string; note: string
  errors: { failed: string; refused: string; blocked: string; limit: string; turns: string }
}> = {
  vi: {
    fab: 'Nhờ AI sửa trang', title: 'Trợ lý AI', subtitle: 'Nói điều bạn muốn, AI sửa trang giúp bạn',
    hello: 'Bạn muốn sửa gì?', helloText: 'AI đọc trang của bạn và sửa ngay trong trình chỉnh sửa. Bạn hoàn tác được mọi lúc.',
    ideas: ['Viết lại phần giới thiệu hay hơn', 'Thêm form liên hệ', 'Sắp xếp lại các phần cho hợp lý', 'Dịch trang sang tiếng Anh'],
    placeholder: 'Ví dụ: thêm giờ mở cửa 8h–22h…', working: 'Đang sửa trang…', applied: 'Đã sửa trang', undone: 'Đã hoàn tác',
    undo: 'Hoàn tác', send: 'Gửi', skip: 'Bỏ qua', answer: 'Câu trả lời của bạn', retry: 'Thử lại', reset: 'Cuộc trò chuyện mới', close: 'Đóng',
    note: 'AI có thể nhầm. Hãy xem lại trang trước khi xuất bản.',
    errors: { failed: 'AI chưa sửa được lần này.', refused: 'AI không thể giúp yêu cầu này.', blocked: 'Nội dung này không được phép trên Perlink.', limit: 'Hôm nay bạn đã dùng hết lượt nhờ AI. Mai quay lại nhé, hoặc nâng cấp gói để có thêm lượt.', turns: 'Cuộc trò chuyện đã dài, hãy bắt đầu cuộc mới.' },
  },
  en: {
    fab: 'Ask AI to edit', title: 'AI assistant', subtitle: 'Say what you want, AI edits your site',
    hello: 'What should we change?', helloText: 'AI reads your site and edits it right in the editor. You can undo anytime.',
    ideas: ['Rewrite my intro to sound better', 'Add a contact form', 'Reorder the sections sensibly', 'Translate the site into Vietnamese'],
    placeholder: 'e.g. add opening hours 8am–10pm…', working: 'Editing your site…', applied: 'Site updated', undone: 'Undone',
    undo: 'Undo', send: 'Send', skip: 'Skip', answer: 'Your answer', retry: 'Try again', reset: 'New chat', close: 'Close',
    note: 'AI can make mistakes. Check your site before publishing.',
    errors: { failed: 'AI couldn’t make that change this time.', refused: 'AI can’t help with this request.', blocked: 'This content isn’t allowed on Perlink.', limit: 'You’ve used today’s AI requests. Come back tomorrow, or upgrade for more.', turns: 'This chat is long; start a new one.' },
  },
  zh: {
    fab: '让 AI 修改页面', title: 'AI 助手', subtitle: '说出你的想法，AI 帮你修改页面',
    hello: '想改什么？', helloText: 'AI 会读取你的页面并直接在编辑器中修改，随时可以撤销。',
    ideas: ['把简介改写得更好', '添加联系表单', '合理调整各部分顺序', '把页面翻译成英文'],
    placeholder: '例如：添加营业时间 8:00–22:00…', working: '正在修改页面…', applied: '页面已修改', undone: '已撤销',
    undo: '撤销', send: '发送', skip: '跳过', answer: '你的回答', retry: '重试', reset: '新对话', close: '关闭',
    note: 'AI 可能出错，发布前请检查页面。',
    errors: { failed: 'AI 这次没能完成修改。', refused: 'AI 无法协助此请求。', blocked: 'Perlink 不允许此内容。', limit: '今天的 AI 次数已用完。明天再来，或升级套餐获取更多次数。', turns: '对话太长了，请开始新对话。' },
  },
  ja: {
    fab: 'AIに編集を頼む', title: 'AIアシスタント', subtitle: 'やりたいことを伝えると、AIがページを編集します',
    hello: '何を変えますか？', helloText: 'AIがページを読み取り、エディタ上で直接編集します。いつでも元に戻せます。',
    ideas: ['自己紹介をもっと魅力的に', 'お問い合わせフォームを追加', 'セクションの順番を整える', 'ページを英語に翻訳'],
    placeholder: '例：営業時間 8:00〜22:00 を追加…', working: 'ページを編集中…', applied: 'ページを更新しました', undone: '元に戻しました',
    undo: '元に戻す', send: '送信', skip: 'スキップ', answer: '回答', retry: 'もう一度', reset: '新しいチャット', close: '閉じる',
    note: 'AIは間違えることがあります。公開前にページを確認してください。',
    errors: { failed: '今回は編集できませんでした。', refused: 'このリクエストには対応できません。', blocked: 'この内容はPerlinkでは許可されていません。', limit: '今日のAI利用回数を使い切りました。明日またどうぞ。プランのアップグレードで回数が増えます。', turns: 'チャットが長くなりました。新しいチャットを始めてください。' },
  },
  ko: {
    fab: 'AI에게 수정 요청', title: 'AI 어시스턴트', subtitle: '원하는 것을 말하면 AI가 페이지를 수정해요',
    hello: '무엇을 바꿀까요?', helloText: 'AI가 페이지를 읽고 에디터에서 바로 수정해요. 언제든 되돌릴 수 있어요.',
    ideas: ['소개글을 더 매력적으로', '문의 폼 추가', '섹션 순서 정리', '페이지를 영어로 번역'],
    placeholder: '예: 영업시간 8:00–22:00 추가…', working: '페이지 수정 중…', applied: '페이지를 수정했어요', undone: '되돌렸어요',
    undo: '되돌리기', send: '보내기', skip: '건너뛰기', answer: '답변', retry: '다시 시도', reset: '새 대화', close: '닫기',
    note: 'AI는 실수할 수 있어요. 게시 전에 페이지를 확인하세요.',
    errors: { failed: '이번에는 수정하지 못했어요.', refused: '이 요청은 도와드릴 수 없어요.', blocked: '이 콘텐츠는 Perlink에서 허용되지 않아요.', limit: '오늘 AI 사용 횟수를 다 썼어요. 내일 다시 오거나 플랜을 업그레이드하세요.', turns: '대화가 길어졌어요. 새 대화를 시작하세요.' },
  },
}
const text = computed(() => TEXT[lang.value])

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
  nextTick(() => input.value?.focus())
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
/* Liquid glass: a light, saturated blur with a bright rim and a soft drop */
.ai-glass,
.ai-fab {
  background: linear-gradient(160deg, rgb(255 255 255 / 0.78), rgb(255 255 255 / 0.52));
  -webkit-backdrop-filter: blur(30px) saturate(190%);
  backdrop-filter: blur(30px) saturate(190%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.95),
    inset 0 0 0 1px rgb(255 255 255 / 0.55),
    inset 0 -1px 0 rgb(0 0 0 / 0.04),
    0 24px 60px -16px rgb(15 23 42 / 0.35),
    0 2px 8px rgb(15 23 42 / 0.08);
}
.dark .ai-glass,
.dark .ai-fab {
  background: linear-gradient(160deg, rgb(40 40 48 / 0.78), rgb(24 24 30 / 0.6));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.14),
    inset 0 0 0 1px rgb(255 255 255 / 0.08),
    0 24px 60px -16px rgb(0 0 0 / 0.6);
}

.ai-fab { transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s; }
.ai-fab:hover { transform: translateY(-2px) scale(1.03); }
.ai-fab:active { transform: scale(0.96); }

/* The coloured glow under the button, breathing */
.ai-halo {
  position: absolute;
  inset: -6px;
  z-index: -1;
  border-radius: 9999px;
  background: conic-gradient(from 0deg, #5ac8fa, #af52de, #ff2d55, #ff9500, #5ac8fa);
  filter: blur(14px);
  opacity: 0.45;
  animation: ai-breathe 3.2s ease-in-out infinite;
}

/* The orb: Apple-Intelligence-like colours turning, with a glass highlight */
.ai-orb {
  position: relative;
  display: inline-block;
  border-radius: 9999px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.5), 0 4px 14px -4px rgb(175 82 222 / 0.6);
}
.ai-orb::before {
  content: '';
  position: absolute;
  inset: -40%;
  background: conic-gradient(from 0deg, #5ac8fa, #007aff, #af52de, #ff2d55, #ff9500, #ffcc00, #5ac8fa);
  animation: ai-spin 6s linear infinite;
  filter: blur(4px);
}
.ai-orb > span {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.9), rgb(255 255 255 / 0) 42%), radial-gradient(circle at 70% 80%, rgb(255 255 255 / 0.25), transparent 50%);
}
.ai-orb.is-busy::before { animation-duration: 1.4s; }

.ai-chip-btn {
  display: flex;
  height: 36px;
  width: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: var(--ui-text-muted);
  background: rgb(120 120 128 / 0.12);
  transition: background 0.2s, transform 0.2s;
}
.ai-chip-btn:hover { background: rgb(120 120 128 / 0.2); }
.ai-chip-btn:active { transform: scale(0.92); }

.ai-suggestion,
.ai-option {
  border-radius: 9999px;
  padding: 8px 14px;
  font-size: 14px;
  color: var(--ui-text-highlighted);
  background: rgb(255 255 255 / 0.6);
  box-shadow: inset 0 0 0 1px rgb(120 120 128 / 0.18), 0 1px 2px rgb(0 0 0 / 0.04);
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s;
}
.ai-option { padding: 6px 12px; font-size: 13px; }
.ai-suggestion:hover,
.ai-option:hover { background: rgb(255 255 255 / 0.9); transform: translateY(-1px); }
.ai-option.is-on { color: white; background: linear-gradient(135deg, #0a84ff, #5e5ce6); box-shadow: none; }
.dark .ai-suggestion,
.dark .ai-option { background: rgb(255 255 255 / 0.08); }

.ai-you { color: white; background: linear-gradient(135deg, #0a84ff, #5e5ce6); box-shadow: 0 6px 16px -8px rgb(10 132 255 / 0.7); }
.ai-bubble { background: rgb(120 120 128 / 0.12); }
.ai-card { background: rgb(255 255 255 / 0.62); box-shadow: inset 0 0 0 1px rgb(120 120 128 / 0.14), 0 8px 24px -14px rgb(15 23 42 / 0.25); }
.dark .ai-card { background: rgb(255 255 255 / 0.06); }

.ai-field {
  width: 100%;
  border-radius: 14px;
  padding: 8px 12px;
  font-size: 14px;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.1);
  outline: none;
  transition: box-shadow 0.2s;
}
.ai-field:focus { box-shadow: 0 0 0 2px rgb(10 132 255 / 0.5); }

.ai-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 9999px;
  padding: 7px 14px;
  font-size: 14px;
  font-weight: 600;
  color: var(--ui-text-highlighted);
  background: rgb(120 120 128 / 0.14);
  transition: background 0.2s, transform 0.2s;
}
.ai-pill-btn:hover { background: rgb(120 120 128 / 0.22); }
.ai-pill-btn:active { transform: scale(0.95); }
.ai-send-pill {
  border-radius: 9999px;
  padding: 7px 16px;
  font-size: 14px;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #0a84ff, #5e5ce6);
  box-shadow: 0 6px 16px -8px rgb(10 132 255 / 0.8);
}

.ai-composer { background: rgb(255 255 255 / 0.7); box-shadow: inset 0 0 0 1px rgb(120 120 128 / 0.18), 0 4px 16px -8px rgb(15 23 42 / 0.2); }
.dark .ai-composer { background: rgb(255 255 255 / 0.07); }
.ai-send { background: linear-gradient(135deg, #0a84ff, #5e5ce6); box-shadow: 0 6px 14px -6px rgb(10 132 255 / 0.8); }
.ai-send:disabled { background: rgb(120 120 128 / 0.3); box-shadow: none; }
.ai-send:not(:disabled):active { transform: scale(0.9); }

/* The thread fades out under the header and above the composer */
.ai-scroll {
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 14px, black calc(100% - 14px), transparent);
  mask-image: linear-gradient(to bottom, transparent, black 14px, black calc(100% - 14px), transparent);
  scrollbar-width: none;
}

.ai-dots { display: inline-flex; gap: 4px; }
.ai-dots i {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: linear-gradient(135deg, #0a84ff, #af52de);
  animation: ai-dot 1.2s ease-in-out infinite;
}
.ai-dots i:nth-child(2) { animation-delay: 0.15s; }
.ai-dots i:nth-child(3) { animation-delay: 0.3s; }

.ai-shimmer {
  background: linear-gradient(90deg, var(--ui-text-muted) 0%, var(--ui-text-highlighted) 45%, #af52de 50%, var(--ui-text-highlighted) 55%, var(--ui-text-muted) 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ai-sweep 2s linear infinite;
}

/* Springs in and out */
.ai-panel-enter-active { transition: opacity 0.3s ease, transform 0.5s cubic-bezier(0.32, 1.4, 0.52, 1); }
.ai-panel-leave-active { transition: opacity 0.2s ease, transform 0.25s ease-in; }
.ai-panel-enter-from,
.ai-panel-leave-to { opacity: 0; transform: translateY(24px) scale(0.92); }
.ai-panel-enter-from { transform-origin: bottom center; }
.ai-fab-enter-active { transition: opacity 0.3s, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1); }
.ai-fab-leave-active { transition: opacity 0.15s, transform 0.15s; }
.ai-fab-enter-from,
.ai-fab-leave-to { opacity: 0; transform: translateY(16px) scale(0.85); }

@keyframes ai-spin { to { transform: rotate(360deg); } }
@keyframes ai-breathe { 0%, 100% { opacity: 0.35; transform: scale(0.96); } 50% { opacity: 0.6; transform: scale(1.04); } }
@keyframes ai-dot { 0%, 80%, 100% { transform: translateY(0); opacity: 0.5; } 40% { transform: translateY(-5px); opacity: 1; } }
@keyframes ai-sweep { from { background-position: 100% 0; } to { background-position: -150% 0; } }

@media (prefers-reduced-motion: reduce) {
  .ai-orb::before, .ai-halo, .ai-dots i, .ai-shimmer { animation: none; }
}
</style>
