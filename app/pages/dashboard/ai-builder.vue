<template>
  <!-- The AI site builder: tell it about the site, answer a few questions,
       look at the page it builds, ask for changes, then create it -->
  <div class="flex min-h-dvh flex-col bg-paper text-ink">
    <header class="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div class="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
        <NuxtLink to="/dashboard" class="flex items-center" :aria-label="text.close">
          <AppLogo variant="mark" :size="28" />
        </NuxtLink>
        <p class="flex flex-1 items-center justify-center gap-1.5 text-sm font-medium text-ink-muted">
          <UIcon name="i-lucide-sparkles" class="size-4 text-tint" />{{ text.heading }}
        </p>
        <UButton to="/dashboard" icon="i-lucide-x" color="neutral" variant="ghost" :aria-label="text.close" />
      </div>
    </header>

    <main class="flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <!-- Not set up, or nothing left today -->
      <div v-if="status && !status.enabled" class="mx-auto max-w-xl rounded-2xl bg-sand p-6 text-center ring-1 ring-line">
        <p class="font-medium">{{ text.unavailable }}</p>
        <UButton class="mt-4" to="/dashboard/new" :label="text.classic" />
      </div>

      <!-- 1. The brief -->
      <section v-else-if="!chatId" class="mx-auto w-full max-w-xl">
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{{ text.brief.title }}</h1>
        <p class="mt-2 text-ink-muted">{{ text.brief.lead }}</p>

        <div class="mt-8 flex flex-wrap gap-2">
          <button
            v-for="goal in SITE_GOALS"
            :key="goal.id"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm ring-1 transition"
            :class="brief.goal === goal.id ? 'bg-ink text-paper ring-ink' : 'ring-line hover:bg-sand'"
            @click="brief.goal = brief.goal === goal.id ? null : goal.id"
          >
            <UIcon :name="goal.icon" class="size-4" />{{ goal[lang].label }}
          </button>
        </div>

        <div class="mt-6 flex items-center gap-4">
          <button type="button" class="group relative size-16 shrink-0 rounded-full" :aria-label="text.brief.photo" @click="photoInput?.click()">
            <span class="flex size-full items-center justify-center overflow-hidden rounded-full bg-sand text-xl font-semibold text-ink-soft ring-1 ring-line">
              <img v-if="avatarPreview" :src="avatarPreview" alt="" class="size-full object-cover">
              <UIcon v-else name="i-lucide-camera" class="size-5" />
            </span>
          </button>
          <p class="text-sm text-ink-muted">{{ text.brief.photoHint }}</p>
          <input ref="photoInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="pickPhoto">
        </div>

        <div class="mt-6 space-y-5">
          <UFormField :label="text.brief.name" required>
            <UInput v-model="brief.name" size="xl" class="w-full" maxlength="60" :placeholder="goalCopy.title" />
          </UFormField>
          <UFormField :label="text.brief.about" required :hint="text.brief.aboutHint">
            <UTextarea v-model="brief.about" :rows="4" autoresize class="w-full" maxlength="1000" :placeholder="text.brief.aboutPlaceholder" />
          </UFormField>
          <UFormField :label="text.brief.details" :hint="text.brief.optional">
            <UTextarea v-model="brief.details" :rows="4" autoresize class="w-full" maxlength="3000" :placeholder="text.brief.detailsPlaceholder" />
          </UFormField>
        </div>

        <div class="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p v-if="status" class="text-sm text-ink-muted">{{ text.left(status.left, status.limit) }}</p>
          <UButton
            size="lg"
            icon="i-lucide-sparkles"
            :label="text.brief.start"
            :loading="busy"
            :disabled="!brief.name.trim() || !brief.about.trim() || !status?.left"
            @click="start"
          />
        </div>
        <p class="mt-6 text-center text-sm text-ink-muted">
          <NuxtLink to="/dashboard/new" class="underline underline-offset-2 hover:text-ink">{{ text.classic }}</NuxtLink>
        </p>
      </section>

      <!-- 2. The conversation, and the page beside it -->
      <section v-else class="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-w-0 space-y-4">
          <div v-for="(item, i) in thread" :key="i" class="flex" :class="item.from === 'me' ? 'justify-end' : 'justify-start'">
            <div
              class="max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm"
              :class="item.from === 'me' ? 'bg-ink text-paper' : item.error ? 'bg-red-50 text-red-900 ring-1 ring-red-200 dark:bg-red-400/10 dark:text-red-100' : 'bg-sand ring-1 ring-line'"
            >
              {{ item.text }}
            </div>
          </div>

          <!-- Claude at work -->
          <div v-if="busy" class="flex items-center gap-3 rounded-2xl bg-sand px-4 py-3 text-sm text-ink-muted ring-1 ring-line">
            <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ waitingText }}
          </div>

          <!-- Its questions -->
          <div v-else-if="ask" class="space-y-4 rounded-2xl p-4 ring-1 ring-line sm:p-5">
            <div v-for="q in ask.questions" :key="q.id" class="space-y-2">
              <p class="text-sm font-medium">{{ q.question }}</p>
              <div v-if="q.options?.length" class="flex flex-wrap gap-2">
                <button
                  v-for="option in q.options"
                  :key="option"
                  type="button"
                  class="rounded-full px-3 py-1 text-sm ring-1 transition"
                  :class="picked(q.id, option) ? 'bg-ink text-paper ring-ink' : 'ring-line hover:bg-sand'"
                  @click="pick(q, option)"
                >
                  {{ option }}
                </button>
              </div>
              <UTextarea v-model="answers[q.id]" :rows="1" autoresize class="w-full" :placeholder="q.placeholder || (q.options?.length ? text.orType : text.answer)" />
            </div>
            <div class="flex flex-wrap justify-end gap-2">
              <UButton color="neutral" variant="ghost" :label="text.skip" @click="reply(true)" />
              <UButton icon="i-lucide-send" :label="text.send" @click="reply(false)" />
            </div>
          </div>

          <!-- Changes after the preview, or a plain reply -->
          <form v-else-if="site || lastWasMessage" class="flex items-end gap-2" @submit.prevent="sendChange">
            <UTextarea v-model="change" :rows="1" autoresize class="flex-1" :placeholder="site ? text.changePlaceholder : text.answer" @keydown.enter.exact.prevent="sendChange" />
            <UButton type="submit" icon="i-lucide-send" :disabled="!change.trim()" :aria-label="text.send" />
          </form>
          <UButton v-if="failed && !busy" color="neutral" variant="outline" icon="i-lucide-rotate-ccw" :label="text.retry" @click="retry" />
        </div>

        <!-- The page, and creating it -->
        <aside class="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div v-if="site && bioData" class="flex justify-center">
            <BioPreview :bio-data="bioData" :username="address || 'your-site'" />
          </div>
          <div v-else class="flex aspect-[9/16] w-full max-w-[296px] items-center justify-center justify-self-center rounded-[2rem] bg-sand text-center text-sm text-ink-muted ring-1 ring-line">
            <span class="px-8">{{ text.previewSoon }}</span>
          </div>

          <SiteTemplatePackNote v-if="site" :template-id="site.templateId" />
          <div v-if="site" class="space-y-3 rounded-2xl p-4 ring-1 ring-line">
            <p class="text-sm font-medium">{{ text.address }}</p>
            <div class="flex items-center rounded-xl px-3 ring-1 ring-line focus-within:ring-2 focus-within:ring-tint">
              <span class="shrink-0 text-sm text-ink-muted">perlink.to/</span>
              <input v-model="address" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" class="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-medium outline-none">
              <UIcon v-if="addressStatus === 'checking'" name="i-lucide-loader-circle" class="size-4 animate-spin text-ink-muted" />
              <UIcon v-else-if="addressStatus === 'available'" name="i-lucide-circle-check" class="size-4 text-success" />
              <UIcon v-else-if="addressStatus === 'taken' || addressStatus === 'invalid'" name="i-lucide-circle-alert" class="size-4 text-error" />
            </div>
            <div v-if="site.addressIdeas.length" class="flex flex-wrap gap-1.5">
              <button v-for="idea in site.addressIdeas" :key="idea" type="button" class="rounded-full px-2.5 py-1 text-xs ring-1 ring-line hover:bg-sand" @click="address = idea">{{ idea }}</button>
            </div>
            <p v-if="addressStatus === 'taken'" class="text-xs text-error">{{ text.taken }}</p>
            <UButton block size="lg" icon="i-lucide-check" :label="text.create" :loading="creating" :disabled="addressStatus !== 'available' || busy" @click="create" />
            <p class="text-xs text-ink-muted">{{ text.createHint }}</p>
          </div>
        </aside>
      </section>
    </main>
    <BillingUpgradeDialog />
  </div>
</template>

<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import { PAGE_TEMPLATES } from '~/data/pageTemplates'
import { SITE_GOALS, type SiteGoalId } from '~/data/siteGoals'
import { toAppLanguage, type AppLanguage } from '#shared/language'
import type { BioBlock, BioData } from '~/types/bio'

definePageMeta({ layout: false, middleware: 'auth', ssr: false })
useHead({ htmlAttrs: { class: 'admin-theme' } })

const { locale } = useI18n()
const lang = computed<AppLanguage>(() => toAppLanguage(locale.value))

const TEXT_EN = {
  close: 'Back to the dashboard',
  heading: 'Build with AI',
  unavailable: 'The AI builder isn’t available right now. You can still make a site from a template.',
  classic: 'Or start from a template instead',
  left: (n: number, of: number) => `${n} of ${of} AI builds left today`,
  brief: {
    title: 'Tell us about your site',
    lead: 'A few lines are enough. The AI asks about anything it needs, builds the page, and you can ask for changes before creating it.',
    photo: 'Photo or logo',
    photoHint: 'Optional: your photo or logo goes at the top of the page.',
    name: 'Name of the page',
    about: 'What it is',
    aboutHint: 'Who it’s for, what you offer',
    aboutPlaceholder: 'e.g. A small café in District 3 with specialty coffee and homemade cakes. We want people to see the menu, find us and book a table.',
    details: 'Details you already have',
    optional: 'Optional',
    detailsPlaceholder: 'Prices, opening hours, address, phone, links to Facebook or your shop… paste anything you have.',
    start: 'Build my site',
  },
  waiting: ['Reading what you wrote…', 'Picking a look…', 'Writing your page…', 'Putting the blocks together…', 'Almost there…'],
  orType: 'Or type your own answer',
  answer: 'Your answer',
  skip: 'Skip',
  send: 'Send',
  answered: 'Answered the questions',
  skipped: 'Skipped the questions',
  changePlaceholder: 'Want something different? e.g. “Make it darker” or “Add a section about our team”',
  previewSoon: 'Your page appears here once it’s built.',
  address: 'Your address',
  taken: 'That address is taken. Try another.',
  create: 'Create this site',
  createHint: 'It’s saved as a draft: add photos and check the details in the editor, then publish.',
  retry: 'Try again',
  errors: {
    refused: 'Sorry, I can’t build this site. Try describing it differently.',
    blocked: 'This site has content that Perlink’s Terms don’t allow, so I can’t build it.',
    failed: 'Something went wrong building the site. Try again in a moment.',
    limitTurns: 'This conversation is long enough: create the site and finish it in the editor, or start a new one.',
    limit: (n: string) => `You’ve used today’s ${n} AI builds. Try again tomorrow, or upgrade for more.`,
  },
  failedCreate: 'Couldn’t create the site',
}
type Text = typeof TEXT_EN
const TEXT: Record<AppLanguage, Text> = {
  en: TEXT_EN,
  vi: {
    close: 'Về bảng điều khiển',
    heading: 'Tạo trang bằng AI',
    unavailable: 'Tính năng tạo trang bằng AI hiện chưa dùng được. Bạn vẫn có thể tạo trang từ mẫu.',
    classic: 'Hoặc tạo từ mẫu có sẵn',
    left: (n: number, of: number) => `Còn ${n}/${of} lượt AI dựng trang hôm nay`,
    brief: {
      title: 'Kể về trang bạn muốn làm',
      lead: 'Vài dòng là đủ. AI sẽ hỏi thêm những gì cần, dựng trang, và bạn có thể yêu cầu sửa trước khi tạo.',
      photo: 'Ảnh đại diện hoặc logo',
      photoHint: 'Không bắt buộc: ảnh hoặc logo sẽ nằm trên đầu trang.',
      name: 'Tên trang',
      about: 'Trang về cái gì',
      aboutHint: 'Dành cho ai, bạn cung cấp gì',
      aboutPlaceholder: 'VD: Quán cà phê nhỏ ở Quận 3, có cà phê đặc sản và bánh nhà làm. Muốn khách xem thực đơn, tìm đường và đặt bàn.',
      details: 'Thông tin bạn đã có',
      optional: 'Không bắt buộc',
      detailsPlaceholder: 'Giá, giờ mở cửa, địa chỉ, số điện thoại, link Facebook hay shop… dán vào bất cứ gì bạn có.',
      start: 'Dựng trang cho tôi',
    },
    waiting: ['Đang đọc thông tin của bạn…', 'Đang chọn giao diện…', 'Đang viết nội dung…', 'Đang sắp xếp các khối…', 'Sắp xong rồi…'],
    orType: 'Hoặc tự nhập câu trả lời',
    answer: 'Câu trả lời của bạn',
    skip: 'Bỏ qua',
    send: 'Gửi',
    answered: 'Đã trả lời các câu hỏi',
    skipped: 'Đã bỏ qua các câu hỏi',
    changePlaceholder: 'Muốn sửa gì? VD: “Đổi sang tông tối” hoặc “Thêm phần giới thiệu đội ngũ”',
    previewSoon: 'Trang của bạn sẽ hiện ở đây khi dựng xong.',
    address: 'Địa chỉ trang',
    taken: 'Địa chỉ này đã có người dùng. Thử tên khác nhé.',
    create: 'Tạo trang này',
    createHint: 'Trang được lưu nháp: thêm ảnh, kiểm tra thông tin trong trình chỉnh sửa rồi đăng.',
    retry: 'Thử lại',
    errors: {
      refused: 'Xin lỗi, mình không dựng được trang này. Bạn thử mô tả theo cách khác nhé.',
      blocked: 'Trang có nội dung mà Điều khoản của Perlink không cho phép, nên mình không dựng được.',
      failed: 'Có lỗi khi dựng trang. Bạn thử lại sau ít phút nhé.',
      limitTurns: 'Cuộc trò chuyện đã khá dài: hãy tạo trang rồi hoàn thiện trong trình chỉnh sửa, hoặc bắt đầu lại.',
      limit: (n: string) => `Bạn đã dùng hết ${n} lượt AI dựng trang hôm nay. Thử lại vào ngày mai, hoặc nâng cấp gói để có thêm lượt.`,
    },
    failedCreate: 'Không tạo được trang',
  },
  zh: {
    ...TEXT_EN,
    close: '返回控制台',
    heading: '用 AI 建站',
    unavailable: 'AI 建站暂时不可用。你仍然可以从模板创建网站。',
    classic: '或者从模板开始',
    left: (n: number, of: number) => `今天还剩 ${n}/${of} 次 AI 建站`,
    brief: {
      title: '介绍一下你的网站',
      lead: '写几行就够了。AI 会询问需要的信息并搭建页面，创建前你还可以要求修改。',
      photo: '照片或标志',
      photoHint: '选填：照片或标志会显示在页面顶部。',
      name: '页面名称',
      about: '这是什么',
      aboutHint: '面向谁，提供什么',
      aboutPlaceholder: '例如：一家小咖啡馆，有精品咖啡和手工蛋糕。希望顾客能看菜单、找到我们并订座。',
      details: '已有的信息',
      optional: '选填',
      detailsPlaceholder: '价格、营业时间、地址、电话、社交或店铺链接……有什么都可以粘贴进来。',
      start: '帮我建站',
    },
    waiting: ['正在阅读你的信息…', '正在挑选外观…', '正在撰写内容…', '正在组合内容块…', '马上就好…'],
    orType: '或者输入你自己的答案',
    answer: '你的回答',
    skip: '跳过',
    send: '发送',
    answered: '已回答问题',
    skipped: '已跳过问题',
    changePlaceholder: '想改什么？例如“换成深色”或“加一段团队介绍”',
    previewSoon: '页面搭建好后会显示在这里。',
    address: '网址',
    taken: '这个网址已被占用，换一个试试。',
    create: '创建这个网站',
    createHint: '网站会保存为草稿：在编辑器中添加照片、检查信息后再发布。',
    retry: '重试',
    errors: {
      refused: '抱歉，我无法搭建这个网站。试着换种方式描述。',
      blocked: '这个网站包含 Perlink 条款不允许的内容，因此无法搭建。',
      failed: '搭建网站时出错了，请稍后再试。',
      limitTurns: '对话已经很长了：先创建网站并在编辑器中完善，或重新开始。',
      limit: (n: string) => `今天的 ${n} 次 AI 建站已用完。明天再试，或升级套餐获得更多次数。`,
    },
    failedCreate: '无法创建网站',
  },
  ja: {
    ...TEXT_EN,
    close: 'ダッシュボードに戻る',
    heading: 'AI でサイトを作る',
    unavailable: 'AI でのサイト作成は現在ご利用いただけません。テンプレートから作成することはできます。',
    classic: 'テンプレートから作成する',
    left: (n: number, of: number) => `今日の AI 作成は残り ${n}/${of} 回`,
    brief: {
      title: 'どんなサイトか教えてください',
      lead: '数行で十分です。AI が必要なことを質問してページを作り、作成前に修正も頼めます。',
      photo: '写真またはロゴ',
      photoHint: '任意：写真やロゴはページの一番上に表示されます。',
      name: 'ページの名前',
      about: 'どんなものか',
      aboutHint: '誰のためか、何を提供するか',
      aboutPlaceholder: '例：スペシャルティコーヒーと手作りケーキの小さなカフェ。メニューを見て、場所を調べて、予約できるようにしたい。',
      details: 'すでにある情報',
      optional: '任意',
      detailsPlaceholder: '料金、営業時間、住所、電話、SNS やショップのリンク…あるものを貼り付けてください。',
      start: 'サイトを作る',
    },
    waiting: ['内容を読んでいます…', 'デザインを選んでいます…', '文章を書いています…', 'ブロックを組み立てています…', 'もうすぐです…'],
    orType: 'または自分で入力',
    answer: '回答',
    skip: 'スキップ',
    send: '送信',
    answered: '質問に回答しました',
    skipped: '質問をスキップしました',
    changePlaceholder: '変えたいところは？例：「暗めにして」「チーム紹介を追加して」',
    previewSoon: 'できあがったページがここに表示されます。',
    address: 'アドレス',
    taken: 'このアドレスは使われています。別のものをお試しください。',
    create: 'このサイトを作成',
    createHint: '下書きとして保存されます。エディターで写真を追加し、内容を確認してから公開してください。',
    retry: 'もう一度',
    errors: {
      refused: '申し訳ありません、このサイトは作成できません。別の説明でお試しください。',
      blocked: 'Perlink の規約で認められていない内容が含まれるため、作成できません。',
      failed: 'サイトの作成中に問題が起きました。少ししてからもう一度お試しください。',
      limitTurns: '会話が長くなりました。サイトを作成してエディターで仕上げるか、最初からやり直してください。',
      limit: (n: string) => `今日の AI 作成 ${n} 回を使い切りました。明日もう一度お試しいただくか、プランをアップグレードしてください。`,
    },
    failedCreate: 'サイトを作成できませんでした',
  },
  ko: {
    ...TEXT_EN,
    close: '대시보드로 돌아가기',
    heading: 'AI로 사이트 만들기',
    unavailable: '지금은 AI 사이트 만들기를 사용할 수 없어요. 템플릿으로는 만들 수 있어요.',
    classic: '템플릿으로 시작하기',
    left: (n: number, of: number) => `오늘 남은 AI 제작 ${n}/${of}회`,
    brief: {
      title: '어떤 사이트인지 알려 주세요',
      lead: '몇 줄이면 충분해요. AI가 필요한 걸 물어보고 페이지를 만들며, 만들기 전에 수정을 요청할 수 있어요.',
      photo: '사진 또는 로고',
      photoHint: '선택 사항: 사진이나 로고가 페이지 맨 위에 들어가요.',
      name: '페이지 이름',
      about: '어떤 곳인가요',
      aboutHint: '누구를 위한 곳인지, 무엇을 제공하는지',
      aboutPlaceholder: '예: 스페셜티 커피와 수제 케이크를 파는 작은 카페. 손님이 메뉴를 보고, 위치를 찾고, 예약할 수 있으면 좋겠어요.',
      details: '이미 있는 정보',
      optional: '선택 사항',
      detailsPlaceholder: '가격, 영업시간, 주소, 전화번호, SNS나 쇼핑몰 링크… 있는 대로 붙여 넣으세요.',
      start: '사이트 만들어 줘',
    },
    waiting: ['내용을 읽는 중…', '디자인을 고르는 중…', '글을 쓰는 중…', '블록을 배치하는 중…', '거의 다 됐어요…'],
    orType: '또는 직접 입력',
    answer: '답변',
    skip: '건너뛰기',
    send: '보내기',
    answered: '질문에 답했어요',
    skipped: '질문을 건너뛰었어요',
    changePlaceholder: '바꾸고 싶은 점은? 예: “더 어둡게” 또는 “팀 소개 추가”',
    previewSoon: '완성된 페이지가 여기에 보여요.',
    address: '주소',
    taken: '이미 사용 중인 주소예요. 다른 주소를 입력해 주세요.',
    create: '이 사이트 만들기',
    createHint: '초안으로 저장돼요. 편집기에서 사진을 추가하고 내용을 확인한 뒤 게시하세요.',
    retry: '다시 시도',
    errors: {
      refused: '죄송해요, 이 사이트는 만들 수 없어요. 다르게 설명해 보세요.',
      blocked: 'Perlink 이용약관에서 허용하지 않는 내용이 있어 만들 수 없어요.',
      failed: '사이트를 만드는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
      limitTurns: '대화가 길어졌어요. 사이트를 만들어 편집기에서 마무리하거나 새로 시작해 주세요.',
      limit: (n: string) => `오늘 AI 제작 ${n}회를 모두 사용했어요. 내일 다시 시도하거나 요금제를 업그레이드하세요.`,
    },
    failedCreate: '사이트를 만들지 못했어요',
  },
}
const text = computed(() => TEXT[lang.value])

// ---------- Status ----------
const status = ref<{ enabled: boolean; left: number; limit: number } | null>(null)
onMounted(async () => {
  status.value = await $fetch<{ enabled: boolean; left: number; limit: number }>('/api/ai-site/status').catch(() => ({ enabled: false, left: 0, limit: 0 }))
})

// ---------- The brief ----------
const brief = reactive<{ goal: SiteGoalId | null; name: string; about: string; details: string }>({ goal: null, name: '', about: '', details: '' })
const goalCopy = computed(() => (SITE_GOALS.find(g => g.id === brief.goal) ?? SITE_GOALS[0]!)[lang.value])

const avatarFile = shallowRef<File | null>(null)
const avatarPreview = ref('')
const photoInput = ref<HTMLInputElement | null>(null)
function pickPhoto(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
  avatarFile.value = file
  avatarPreview.value = URL.createObjectURL(file)
}

// ---------- The conversation ----------
interface Ask { message: string; questions: { id: string; question: string; options?: string[]; multiple?: boolean; placeholder?: string }[] }
interface Site { templateId: string; language: string; title: string; bio: string; blocks: BioBlock[]; addressIdeas: string[]; summary: string }
type Line = { type: 'chat'; chatId: string } | { type: 'ping' } | { type: 'ask'; ask: Ask } | { type: 'site'; site: Site; left: number } | { type: 'message'; text: string } | { type: 'error'; code: string; text?: string }

const chatId = ref<string | null>(null)
const thread = ref<{ from: 'me' | 'ai'; text: string; error?: boolean }[]>([])
const ask = ref<Ask | null>(null)
const answers = reactive<Record<string, string>>({})
const site = ref<Site | null>(null)
const busy = ref(false)
const failed = ref(false)
const lastWasMessage = ref(false)
const change = ref('')
let lastRequest: Record<string, unknown> | null = null

// Words that change while Claude works, so a long build doesn't look stuck
const waitStep = ref(0)
let waitTimer: ReturnType<typeof setInterval> | undefined
const waitingText = computed(() => text.value.waiting[Math.min(waitStep.value, text.value.waiting.length - 1)])

async function turn(body: Record<string, unknown>) {
  busy.value = true
  failed.value = false
  ask.value = null
  lastWasMessage.value = false
  lastRequest = body
  waitStep.value = 0
  waitTimer = setInterval(() => waitStep.value++, 9000)
  let finished = false
  try {
    const res = await fetch('/api/ai-site/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId: chatId.value ?? undefined, ...body }) })
    if (!res.ok || !res.body) throw new Error(String(res.status))
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      let newline
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const raw = buffer.slice(0, newline).trim()
        buffer = buffer.slice(newline + 1)
        if (raw) finished = handle(JSON.parse(raw) as Line) || finished
      }
    }
    if (!finished) throw new Error('cut off')
  } catch {
    fail(text.value.errors.failed)
  } finally {
    clearInterval(waitTimer)
    busy.value = false
  }
}

/** True once the turn's result came */
function handle(line: Line): boolean {
  switch (line.type) {
    case 'chat':
      chatId.value = line.chatId
      return false
    case 'ping':
      return false
    case 'ask':
      ask.value = line.ask
      for (const key of Object.keys(answers)) delete answers[key]
      if (line.ask.message) thread.value.push({ from: 'ai', text: line.ask.message })
      return true
    case 'site':
      site.value = line.site
      if (status.value) status.value.left = line.left
      thread.value.push({ from: 'ai', text: line.site.summary })
      if (!address.value && line.site.addressIdeas[0]) address.value = line.site.addressIdeas[0]
      useAnalytics().track('ai_site_built', { template: line.site.templateId, blocks: line.site.blocks.length })
      return true
    case 'message':
      lastWasMessage.value = true
      if (line.text) thread.value.push({ from: 'ai', text: line.text })
      return true
    case 'error': {
      const e = text.value.errors
      const words = line.code === 'refused' ? e.refused : line.code === 'blocked' ? e.blocked
        : line.code === 'limit' ? (line.text === 'turns' ? e.limitTurns : e.limit(line.text ?? '')) : e.failed
      fail(words, line.code === 'failed')
      return true
    }
  }
}

function fail(words: string, canRetry = true) {
  thread.value.push({ from: 'ai', text: words, error: true })
  failed.value = canRetry
  // After a failure they can still write: a plain reply box
  if (!site.value) lastWasMessage.value = true
}

function start() {
  const goal = SITE_GOALS.find(g => g.id === brief.goal)
  thread.value = [{ from: 'me', text: [brief.name.trim(), brief.about.trim(), brief.details.trim()].filter(Boolean).join('\n\n') }]
  useAnalytics().track('ai_site_start', { goal: brief.goal })
  turn({ brief: { goal: goal ? goal.en.label : undefined, name: brief.name.trim(), about: brief.about.trim(), details: brief.details.trim() || undefined, lang: lang.value } })
}

const retry = () => lastRequest && turn(lastRequest)

const picked = (id: string, option: string) => (answers[id] ?? '').split(', ').includes(option)
function pick(q: Ask['questions'][number], option: string) {
  if (!q.multiple) {
    answers[q.id] = picked(q.id, option) ? '' : option
    return
  }
  const list = (answers[q.id] ?? '').split(', ').filter(Boolean)
  answers[q.id] = (list.includes(option) ? list.filter(x => x !== option) : [...list, option]).join(', ')
}

function reply(skip: boolean) {
  const given = skip ? {} : Object.fromEntries(Object.entries(answers).filter(([, v]) => v.trim()))
  const lines = skip ? [] : (ask.value?.questions ?? []).filter(q => given[q.id]).map(q => `${q.question}\n→ ${given[q.id]}`)
  thread.value.push({ from: 'me', text: lines.length ? lines.join('\n\n') : text.value.skipped })
  turn({ answers: given })
}

function sendChange() {
  const words = change.value.trim()
  if (!words || busy.value) return
  thread.value.push({ from: 'me', text: words })
  change.value = ''
  turn({ text: words })
}

// ---------- The preview ----------
const template = computed(() => PAGE_TEMPLATES.find(t => t.id === site.value?.templateId))
const bioData = computed<BioData | null>(() => {
  if (!site.value || !template.value) return null
  const content = template.value.build()
  return {
    title: site.value.title,
    bio: site.value.bio,
    avatarUrl: avatarPreview.value,
    templateId: 'modern',
    themeConfig: { ...content.themeConfig, language: site.value.language, pageMode: '2d' },
    blocks: site.value.blocks,
  }
})

// ---------- Address and creating ----------
const address = ref('')
const addressStatus = ref<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle')
const checkAddress = useDebounceFn(async (value: string) => {
  const res = await $fetch<{ success: boolean }>('/api/check_bio_username_exists', { method: 'POST', body: { username: value } }).catch(() => null)
  if (value === address.value) addressStatus.value = res?.success ? 'available' : 'taken'
}, 350)
watch(address, (raw) => {
  const value = raw.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 30)
  if (value !== raw) {
    address.value = value
    return
  }
  if (value.length < 3) addressStatus.value = value ? 'invalid' : 'idle'
  else {
    addressStatus.value = 'checking'
    checkAddress(value)
  }
})

const { createSite } = useCreateSite()
const creating = ref(false)
const toast = useToast()
async function create() {
  if (!site.value || creating.value) return
  creating.value = true
  try {
    const username = await createSite({
      username: address.value,
      templateId: site.value.templateId,
      title: site.value.title,
      bio: site.value.bio,
      avatarFile: avatarFile.value,
      blocks: site.value.blocks,
      language: site.value.language,
    })
    useAnalytics().track('site_created', { from: 'ai_builder', template: site.value.templateId, photo: !!avatarFile.value })
    await navigateTo(`/dashboard/site/${username}`)
  } catch (error: any) {
    if (useUpgradePrompt().fromError(error)) return
    toast.add({ title: text.value.failedCreate, description: error?.data?.statusMessage || error?.message, color: 'error' })
    addressStatus.value = 'checking'
    checkAddress(address.value)
  } finally {
    creating.value = false
  }
}

const PAGE_TITLE: Record<AppLanguage, string> = { en: 'Build with AI', vi: 'Tạo trang bằng AI', zh: '用 AI 建站', ja: 'AI でサイトを作る', ko: 'AI로 사이트 만들기' }
useSeoMeta({ title: () => `${PAGE_TITLE[lang.value]} — Perlink`, robots: 'noindex, nofollow' })
</script>
