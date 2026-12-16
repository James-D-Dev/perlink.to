import type { H3Event } from 'h3'
import { getDB } from './db'
import { escapeHtml } from './email'
import type { AppLanguage } from '#shared/language'

// Perlink's email templates: one branded layout (logo, white card, button,
// footer) and the words of each email, in English, Vietnamese, Simplified
// Chinese, Japanese and Korean. The words
// and the layout's colour/footer can be changed in Superadmin → Email
// templates; changes are kept in app_settings ("email_template:<id>",
// "email_layout") over the defaults here.
//
// Words are plain text with {{variables}}: a blank line starts a paragraph,
// lines starting "- " or "1. " make a list, **text** is bold.

export interface TemplateWords {
  subject: string
  /** Big title in the card (optional) */
  heading: string
  body: string
  /** Button label (the link is set by the email) */
  button: string
  /** Small print under the button */
  note: string
}

export interface TemplateDef {
  id: string
  name: string
  description: string
  /** Who gets it */
  audience: 'user' | 'site owner' | 'admin'
  /** Variables and a sample value, for the editor and previews */
  variables: Record<string, string>
  /** The button's link for previews (each email sets its own) */
  sampleUrl?: string
  /** Sample details table, for previews of emails that have one */
  sampleRows?: [string, string][]
  /** A picture across the top of the card */
  hero?: { src: string; alt: string; width: number; height: number }
  defaults: Record<AppLanguage, TemplateWords>
}

export const EMAIL_TEMPLATES: TemplateDef[] = [
  {
    id: 'welcome',
    name: 'Welcome',
    description: 'Sent once when someone creates an account (Google, Facebook, TikTok).',
    audience: 'user',
    variables: { name: 'Linh' },
    sampleUrl: 'https://perlink.to/dashboard',
    hero: { src: 'https://perlink.to/images/email/welcome-hero.jpg', alt: 'A Perlink 3D room under a cherry tree', width: 1120, height: 588 },
    defaults: {
      en: {
        subject: 'Welcome to Perlink 👋',
        heading: 'Welcome to Perlink, {{name}} 👋',
        body: 'Your own site, or a whole 3D world, is a few minutes away. Here’s how to get your first one live:\n\n1. **Create a site.** Add your links, photos and contact buttons, or start from a ready-made theme.\n2. **Make it yours.** Pick colours, step into a 3D room, add a password or an opening time.\n3. **Share it.** Put your link in your bio, print it on a QR code or send it in a message.\n\n{{button}}\n\nHappy building,\n**The Perlink team**',
        button: 'Open your dashboard',
        note: 'Questions or ideas? Just reply to this email. It comes straight to us.',
      },
      vi: {
        subject: 'Chào mừng bạn đến với Perlink 👋',
        heading: 'Chào mừng {{name}} đến với Perlink 👋',
        body: 'Trang web của riêng bạn, hay cả một thế giới 3D, chỉ cách bạn vài phút. Ba bước để trang đầu tiên lên sóng:\n\n1. **Tạo trang.** Thêm liên kết, hình ảnh, nút liên hệ, hoặc bắt đầu từ một theme có sẵn.\n2. **Tuỳ chỉnh theo ý bạn.** Chọn màu sắc, bước vào phòng 3D, đặt mật khẩu hoặc giờ mở trang.\n3. **Chia sẻ.** Gắn link vào bio, in thành mã QR hoặc gửi qua tin nhắn.\n\n{{button}}\n\nChúc bạn sáng tạo vui,\n**Đội ngũ Perlink**',
        button: 'Mở trang quản lý',
        note: 'Có câu hỏi hay góp ý? Bạn chỉ cần trả lời email này, thư sẽ đến thẳng đội ngũ Perlink.',
      },
      zh: {
        subject: '欢迎来到 Perlink 👋',
        heading: '{{name}}，欢迎来到 Perlink 👋',
        body: '只需几分钟，你就能拥有自己的网站，甚至一整个 3D 世界。三步让你的第一个网站上线：\n\n1. **创建网站。** 添加链接、照片和联系按钮，或直接从现成的主题开始。\n2. **打造你的风格。** 挑选配色，走进 3D 房间，设置密码或开放时间。\n3. **分享出去。** 把链接放进个人简介，印成二维码，或在消息里发给朋友。\n\n{{button}}\n\n祝你创作愉快，\n**Perlink 团队**',
        button: '打开控制台',
        note: '有问题或想法？直接回复这封邮件，它会直接送到我们手上。',
      },
      ja: {
        subject: 'Perlink へようこそ 👋',
        heading: '{{name}}さん、Perlink へようこそ 👋',
        body: 'あなただけのサイト、そして 3D の世界まで、ほんの数分で作れます。最初のサイトを公開するまでの 3 ステップです。\n\n1. **サイトを作る。** リンクや写真、連絡先ボタンを追加するか、用意されたテーマから始めましょう。\n2. **自分らしく仕上げる。** 色を選んだり、3D ルームに入ってみたり、パスワードや公開時間を設定したりできます。\n3. **シェアする。** プロフィールにリンクを載せたり、QR コードにして印刷したり、メッセージで送ったりしましょう。\n\n{{button}}\n\n楽しいサイトづくりを！\n**Perlink チーム**',
        button: 'ダッシュボードを開く',
        note: 'ご質問やご意見は、このメールにそのまま返信してください。私たちに直接届きます。',
      },
      ko: {
        subject: 'Perlink에 오신 것을 환영해요 👋',
        heading: '{{name}}님, Perlink에 오신 것을 환영합니다 👋',
        body: '나만의 사이트, 나아가 3D 세계까지 몇 분이면 만들 수 있어요. 첫 사이트를 공개하는 세 단계를 알려 드릴게요.\n\n1. **사이트 만들기.** 링크, 사진, 연락 버튼을 추가하거나 준비된 테마로 시작하세요.\n2. **나답게 꾸미기.** 색상을 고르고, 3D 룸에 들어가 보고, 비밀번호나 공개 시간을 설정해 보세요.\n3. **공유하기.** 프로필에 링크를 넣고, QR 코드로 인쇄하거나 메시지로 보내 보세요.\n\n{{button}}\n\n즐겁게 만들어 보세요!\n**Perlink 팀**',
        button: '대시보드 열기',
        note: '궁금한 점이나 아이디어가 있나요? 이 메일에 답장하시면 저희에게 바로 전달돼요.',
      },
    },
  },
  {
    id: 'nudge_no_site',
    name: 'No site yet',
    description: 'Sent once, 1 to 7 days after signing up, to people who haven’t made a site.',
    audience: 'user',
    variables: { name: 'Linh' },
    sampleUrl: 'https://perlink.to/dashboard/new',
    hero: { src: 'https://perlink.to/images/email/welcome-hero.jpg', alt: 'A Perlink 3D room under a cherry tree', width: 1120, height: 588 },
    defaults: {
      en: {
        subject: 'Your Perlink site is 2 minutes away',
        heading: 'Ready when you are, {{name}}',
        body: 'You signed up for Perlink but haven’t made your site yet. It’s quicker than it looks: pick a theme, add your links, and it’s live.\n\nA few ideas to start from:\n\n- **Link in bio** for Instagram or TikTok\n- **Personal page** with your photos and contact buttons\n- **3D room** that visitors can walk around\n- **Birthday, wedding or Valentine** page for someone special\n\n{{button}}\n\nSee you inside,\n**The Perlink team**',
        button: 'Make my site',
        note: 'We won’t remind you about this again. Stuck on something? Reply and tell us.',
      },
      vi: {
        subject: 'Trang Perlink của bạn chỉ cách 2 phút',
        heading: 'Sẵn sàng khi bạn sẵn sàng, {{name}}',
        body: 'Bạn đã đăng ký Perlink nhưng chưa tạo trang. Nhanh hơn bạn nghĩ: chọn một theme, thêm link, vậy là trang đã lên sóng.\n\nVài ý tưởng để bắt đầu:\n\n- **Link in bio** cho Instagram hoặc TikTok\n- **Trang cá nhân** với ảnh và nút liên hệ\n- **Phòng 3D** để khách dạo quanh\n- **Trang sinh nhật, cưới hoặc Valentine** tặng người đặc biệt\n\n{{button}}\n\nHẹn gặp bạn bên trong,\n**Đội ngũ Perlink**',
        button: 'Tạo trang của tôi',
        note: 'Chúng tôi sẽ không nhắc lại việc này. Đang vướng chỗ nào? Trả lời email này để kể cho chúng tôi.',
      },
      zh: {
        subject: '只需 2 分钟，你的 Perlink 网站就能上线',
        heading: '{{name}}，随时等你开始',
        body: '你已经注册了 Perlink，但还没有创建网站。其实比想象中更快：选一个主题，加上你的链接，网站就上线了。\n\n几个灵感供你参考：\n\n- **Link in bio**，放在 Instagram、TikTok 或小红书的简介里\n- **个人主页**，展示你的照片和联系按钮\n- **3D 房间**，访客可以在里面四处走走\n- **生日、婚礼或情人节**页面，送给特别的人\n\n{{button}}\n\n我们等你，\n**Perlink 团队**',
        button: '创建我的网站',
        note: '这件事我们只提醒这一次。遇到问题了？回复这封邮件告诉我们。',
      },
      ja: {
        subject: 'Perlink のサイトは 2 分で作れます',
        heading: '{{name}}さん、準備ができたらいつでもどうぞ',
        body: 'Perlink にご登録いただきましたが、まだサイトが作成されていないようです。思っているより簡単です。テーマを選んでリンクを追加すれば、すぐに公開できます。\n\nこんなサイトから始めてみませんか。\n\n- Instagram や TikTok 用の **リンクまとめ（Link in bio）**\n- 写真や連絡先ボタンを載せた **個人ページ**\n- 訪れた人が歩き回れる **3D ルーム**\n- 大切な人に贈る **誕生日・結婚式・バレンタイン** のページ\n\n{{button}}\n\nお待ちしています。\n**Perlink チーム**',
        button: 'サイトを作成する',
        note: 'このリマインドはこの一通だけです。お困りのことがあれば、このメールに返信してお知らせください。',
      },
      ko: {
        subject: 'Perlink 사이트, 2분이면 만들 수 있어요',
        heading: '{{name}}님, 준비되면 언제든 시작하세요',
        body: 'Perlink에 가입하셨지만 아직 사이트를 만들지 않으셨어요. 생각보다 빨라요. 테마를 고르고 링크를 추가하면 바로 공개돼요.\n\n이런 아이디어로 시작해 보세요.\n\n- Instagram이나 TikTok용 **링크 인 바이오**\n- 사진과 연락 버튼을 담은 **개인 페이지**\n- 방문자가 둘러볼 수 있는 **3D 룸**\n- 특별한 사람을 위한 **생일, 결혼식, 발렌타인** 페이지\n\n{{button}}\n\n곧 만나요,\n**Perlink 팀**',
        button: '내 사이트 만들기',
        note: '이 일로는 한 번만 알려 드려요. 막히는 부분이 있나요? 이 메일에 답장으로 알려 주세요.',
      },
    },
  },
  {
    id: 'nudge_draft',
    name: 'Draft not published',
    description: 'Sent once to people whose first site was made 2 to 30 days ago and who have nothing live yet. From the founder; the button opens their editor.',
    audience: 'user',
    variables: { name: 'Linh', site: 'Linh’s studio', link: 'perlink.to/linh' },
    sampleUrl: 'https://perlink.to/dashboard/site/linh',
    defaults: {
      en: {
        subject: 'Your Perlink site is still a draft',
        heading: '',
        body: 'Hi {{name}}, it’s James, I make Perlink.\n\nYou started **{{site}}** a few days ago, but it’s still a draft, so nobody can see it yet. Once you publish, it lives at **{{link}}** and you can put it in your bio or send it to anyone.\n\nIt doesn’t have to be perfect. You can keep editing after it’s live, and every change shows up straight away.\n\n{{button}}\n\nIf something got in the way (a bug, a missing feature, something confusing), just reply. I read every email.\n\nJames\nFounder, Perlink',
        button: 'Finish and publish',
        note: 'Just this one email about it.',
      },
      vi: {
        subject: 'Trang Perlink của bạn vẫn đang là bản nháp',
        heading: '',
        body: 'Chào {{name}}, mình là James, người làm ra Perlink.\n\nVài hôm trước bạn đã bắt đầu làm **{{site}}**, nhưng trang vẫn đang là bản nháp nên chưa ai xem được. Khi bạn đăng, trang sẽ có địa chỉ **{{link}}** để gắn vào bio hoặc gửi cho bất kỳ ai.\n\nKhông cần hoàn hảo đâu. Đăng rồi bạn vẫn sửa tiếp được, sửa đến đâu trang cập nhật đến đó.\n\n{{button}}\n\nNếu có gì làm bạn khựng lại (lỗi, thiếu tính năng, chỗ nào khó hiểu), bạn cứ trả lời email này. Mình đọc hết từng thư.\n\nJames\nNhà sáng lập Perlink',
        button: 'Hoàn thiện và đăng trang',
        note: 'Chỉ một email về chuyện này thôi.',
      },
      zh: {
        subject: '你的 Perlink 网站还是草稿',
        heading: '',
        body: '{{name}}，你好，我是 James，Perlink 的创始人。\n\n几天前你开始制作 **{{site}}**，但它还是草稿，别人暂时看不到。发布之后，它的地址就是 **{{link}}**，可以放进个人简介，或发给任何人。\n\n不必做到完美。发布后也能继续编辑，改动会立即生效。\n\n{{button}}\n\n如果遇到了什么阻碍（bug、缺少的功能、看不懂的地方），直接回复这封邮件就好，每一封我都会看。\n\nJames\nPerlink 创始人',
        button: '完成并发布',
        note: '关于这件事，只有这一封邮件。',
      },
      ja: {
        subject: 'Perlink のサイトがまだ下書きのままです',
        heading: '',
        body: '{{name}}さん、こんにちは。Perlink を作っている James です。\n\n数日前に **{{site}}** を作り始めていただきましたが、まだ下書きのため、ほかの人からは見えない状態です。公開すると **{{link}}** でアクセスできるようになり、プロフィールに載せたり、誰にでも送ったりできます。\n\n完璧でなくても大丈夫です。公開後も編集を続けられ、変更はすぐに反映されます。\n\n{{button}}\n\nもし何かで手が止まっていたら（不具合、足りない機能、わかりにくいところなど）、このメールに返信してください。すべて私が目を通しています。\n\nJames\nPerlink 創業者',
        button: '仕上げて公開する',
        note: 'このご案内は一度だけです。',
      },
      ko: {
        subject: 'Perlink 사이트가 아직 임시 저장 상태예요',
        heading: '',
        body: '{{name}}님, 안녕하세요. Perlink를 만들고 있는 James입니다.\n\n며칠 전 **{{site}}** 사이트를 만들기 시작하셨는데, 아직 임시 저장 상태라 다른 사람은 볼 수 없어요. 공개하면 **{{link}}** 주소가 생기고, 프로필에 넣거나 누구에게나 보낼 수 있어요.\n\n완벽하지 않아도 괜찮아요. 공개한 뒤에도 계속 수정할 수 있고, 바뀐 내용은 바로 반영돼요.\n\n{{button}}\n\n혹시 막히는 부분이 있었다면(오류, 없는 기능, 헷갈리는 부분 등) 이 메일에 답장해 주세요. 모든 답장을 제가 직접 읽어요.\n\nJames\nPerlink 창업자',
        button: '마무리하고 공개하기',
        note: '이 안내는 한 번만 보내드려요.',
      },
    },
  },
  {
    id: 'nudge_live_trial',
    name: 'Live site: try Plus',
    description: 'Sent once to people on the free plan who haven’t had a trial, when a live site has 10+ views (or 2+ views and has been up 3+ days). Offers the free card trial.',
    audience: 'user',
    variables: { name: 'Linh', site: 'Linh’s studio', link: 'perlink.to/linh', views: '42', plan: 'Plus', days: '7' },
    sampleUrl: 'https://perlink.to/dashboard/upgrade?plan=plus',
    defaults: {
      en: {
        subject: 'Your site has been opened {{views}} times',
        heading: '',
        body: 'Hi {{name}},\n\n**{{link}}** has been opened **{{views}} times** so far. That’s real people looking at something you made, so it’s a good moment to see what more it can do.\n\nYou can try **{{plan}}** free for {{days}} days:\n\n- Your own domain (like yourname.com)\n- Up to 10 live sites\n- Pro themes, a password or an opening time\n- A full year of visitor stats\n\nYou add a card to start, nothing is charged for {{days}} days, and you can cancel from your dashboard any time before then. If it’s not for you, you simply go back to the free plan.\n\n{{button}}\n\nAny questions, just reply. It comes straight to me.\n\nJames\nFounder, Perlink',
        button: 'Try {{plan}} free for {{days}} days',
        note: '',
      },
      vi: {
        subject: 'Trang của bạn đã được mở {{views}} lần',
        heading: '',
        body: 'Chào {{name}},\n\n**{{link}}** đã được mở **{{views}} lần** rồi. Đó là những người thật đang xem thứ bạn làm ra, nên đây là lúc hay để thử xem trang còn làm được gì nữa.\n\nBạn có thể dùng thử gói **{{plan}}** miễn phí {{days}} ngày:\n\n- Tên miền riêng (kiểu tenban.com)\n- Tối đa 10 trang đang đăng\n- Theme Pro, đặt mật khẩu hoặc giờ mở trang\n- Thống kê lượt xem cả năm\n\nBạn thêm thẻ để bắt đầu, {{days}} ngày đầu không bị trừ tiền, và có thể huỷ ngay trong trang quản lý bất cứ lúc nào trước khi hết hạn. Nếu thấy không hợp, bạn chỉ đơn giản quay về gói miễn phí.\n\n{{button}}\n\nCó gì thắc mắc, bạn cứ trả lời email này, thư sẽ đến thẳng chỗ mình.\n\nJames\nNhà sáng lập Perlink',
        button: 'Dùng thử {{plan}} miễn phí {{days}} ngày',
        note: '',
      },
      zh: {
        subject: '你的网站已被打开 {{views}} 次',
        heading: '',
        body: '{{name}}，你好：\n\n**{{link}}** 到目前为止已被打开 **{{views}} 次**。这些都是真实的人在看你做的东西，现在正是看看它还能做什么的好时机。\n\n你可以免费试用 **{{plan}}** {{days}} 天：\n\n- 绑定自己的域名（比如 yourname.com）\n- 最多 10 个上线的网站\n- Pro 主题、访问密码或定时开放\n- 一整年的访问统计\n\n开始时需要添加一张卡，{{days}} 天内不会扣任何费用，到期前随时可以在控制台取消。如果觉得不合适，回到免费版就好。\n\n{{button}}\n\n有任何问题，直接回复这封邮件，它会直接到我这里。\n\nJames\nPerlink 创始人',
        button: '免费试用 {{plan}} {{days}} 天',
        note: '',
      },
      ja: {
        subject: 'あなたのサイトが {{views}} 回ひらかれました',
        heading: '',
        body: '{{name}}さん、こんにちは。\n\n**{{link}}** はこれまでに **{{views}} 回** ひらかれています。あなたが作ったものを、実際に人が見てくれているということです。サイトでできることを少し広げてみるのに、ちょうどいいタイミングかもしれません。\n\n**{{plan}}** プランを {{days}} 日間無料でお試しいただけます。\n\n- 独自ドメイン（yourname.com など）\n- 公開できるサイトは最大 10 件\n- Pro テーマ、パスワードや公開時間の設定\n- 1 年分のアクセス解析\n\n開始時にカードの登録が必要ですが、{{days}} 日間は一切請求されません。期間中はダッシュボードからいつでも解約できます。合わなければ、無料プランに戻るだけです。\n\n{{button}}\n\nご質問があれば、このメールに返信してください。私に直接届きます。\n\nJames\nPerlink 創業者',
        button: '{{plan}} を {{days}} 日間無料で試す',
        note: '',
      },
      ko: {
        subject: '내 사이트가 {{views}}번 열렸어요',
        heading: '',
        body: '{{name}}님, 안녕하세요.\n\n**{{link}}** 페이지가 지금까지 **{{views}}번** 열렸어요. 직접 만든 사이트를 실제로 사람들이 보고 있다는 뜻이에요. 사이트로 할 수 있는 걸 더 넓혀 보기 좋은 때예요.\n\n**{{plan}}** 플랜을 {{days}}일 동안 무료로 써 보실 수 있어요.\n\n- 나만의 도메인 연결 (예: yourname.com)\n- 최대 10개 사이트 공개\n- Pro 테마, 비밀번호나 공개 시간 설정\n- 1년치 방문 통계\n\n시작할 때 카드를 등록하지만 {{days}}일 동안은 결제되지 않고, 그 전에 대시보드에서 언제든 해지할 수 있어요. 맞지 않으면 그냥 무료 플랜으로 돌아가요.\n\n{{button}}\n\n궁금한 점은 이 메일에 답장해 주세요. 저에게 바로 와요.\n\nJames\nPerlink 창업자',
        button: '{{plan}} {{days}}일 무료로 써 보기',
        note: '',
      },
    },
  },
  {
    id: 'nudge_trial_ended',
    name: 'Trial ended: what was missing?',
    description: 'Sent once, 1 to 21 days after a card trial ended without a payment, unless they already wrote why when cancelling. Asks why (replies land in Superadmin → Emails) and mentions Starter.',
    audience: 'user',
    variables: { name: 'Linh', plan: 'Plus', price: '$6' },
    sampleUrl: 'https://perlink.to/dashboard/upgrade?plan=starter',
    defaults: {
      en: {
        subject: 'Can I ask you one thing?',
        heading: '',
        body: 'Hi {{name}},\n\nYour {{plan}} trial ended and you decided not to keep it. That’s completely fine, and you weren’t charged anything.\n\nI’d really like to know why, though. Was something missing, confusing, or just too expensive? A line or two in reply is plenty. I read every answer myself, and they decide what I build next.\n\nIf {{plan}} was more than you need, **Starter** is {{price}} a month: Pro themes, up to 3 live sites, a password or an opening time, and a shop.\n\n{{button}}\n\nThanks for giving it a try,\nJames\nFounder, Perlink',
        button: 'See Starter',
        note: '',
      },
      vi: {
        subject: 'Cho mình hỏi bạn một câu nhé?',
        heading: '',
        body: 'Chào {{name}},\n\nGói dùng thử {{plan}} của bạn đã kết thúc và bạn quyết định không tiếp tục. Hoàn toàn không sao cả, và bạn không bị trừ đồng nào.\n\nNhưng mình rất muốn biết lý do. Thiếu tính năng gì, có chỗ nào khó dùng, hay đơn giản là giá cao quá? Bạn trả lời email này vài dòng là đủ. Mình tự đọc từng thư, và chính những câu trả lời này quyết định mình làm gì tiếp theo.\n\nNếu {{plan}} nhiều hơn mức bạn cần, gói **Starter** chỉ {{price}} một tháng: theme Pro, tối đa 3 trang đang đăng, đặt mật khẩu hoặc giờ mở trang, và cửa hàng.\n\n{{button}}\n\nCảm ơn bạn đã dùng thử,\nJames\nNhà sáng lập Perlink',
        button: 'Xem gói Starter',
        note: '',
      },
      zh: {
        subject: '可以问你一个问题吗？',
        heading: '',
        body: '{{name}}，你好：\n\n你的 {{plan}} 试用已经结束，你决定不继续使用。这完全没关系，你也没有被扣任何费用。\n\n不过我很想知道原因。是缺了什么功能、有地方不好用，还是价格太高？回复一两句就好。每一封回复我都会亲自看，它们决定了我接下来做什么。\n\n如果 {{plan}} 超出了你的需要，**Starter** 每月只要 {{price}}：Pro 主题、最多 3 个上线的网站、访问密码或定时开放，还有商店功能。\n\n{{button}}\n\n谢谢你愿意试一试，\nJames\nPerlink 创始人',
        button: '看看 Starter',
        note: '',
      },
      ja: {
        subject: 'ひとつだけ、お聞きしてもいいですか？',
        heading: '',
        body: '{{name}}さん、こんにちは。\n\n{{plan}} の無料お試しが終了し、継続はされませんでした。まったく問題ありませんし、料金も一切発生していません。\n\nただ、理由をぜひ教えていただけないでしょうか。足りない機能があったのか、使いにくいところがあったのか、それとも価格が高すぎたのか。このメールに一言二言返信いただくだけで十分です。返信はすべて私自身が読んでいて、次に何を作るかを決める手がかりにしています。\n\n{{plan}} では多すぎるようでしたら、**Starter** は月 {{price}} です。Pro テーマ、最大 3 件のサイト公開、パスワードや公開時間の設定、ショップ機能が使えます。\n\n{{button}}\n\nお試しいただき、ありがとうございました。\nJames\nPerlink 創業者',
        button: 'Starter を見る',
        note: '',
      },
      ko: {
        subject: '한 가지만 여쭤봐도 될까요?',
        heading: '',
        body: '{{name}}님, 안녕하세요.\n\n{{plan}} 무료 체험이 끝났고, 계속 이용하지 않기로 하셨네요. 전혀 괜찮아요. 결제된 금액도 없어요.\n\n다만 이유가 정말 궁금해요. 부족한 기능이 있었는지, 쓰기 불편한 부분이 있었는지, 아니면 가격이 부담됐는지요. 이 메일에 한두 줄만 답장해 주셔도 충분해요. 모든 답장을 제가 직접 읽고, 다음에 무엇을 만들지 정하는 데 반영해요.\n\n{{plan}} 플랜이 필요 이상이었다면, **Starter**는 월 {{price}}예요. Pro 테마, 최대 3개 사이트 공개, 비밀번호나 공개 시간 설정, 상점 기능을 쓸 수 있어요.\n\n{{button}}\n\n써 봐 주셔서 고마워요,\nJames\nPerlink 창업자',
        button: 'Starter 보기',
        note: '',
      },
    },
  },
  {
    id: 'occasion_reminder',
    name: 'Special day coming',
    description: 'Sent 14 days before the day a site was made for (a birthday, an anniversary…), each year, to its owner. Set in the site’s settings.',
    audience: 'user',
    variables: { name: 'Linh', occasion: 'birthday', site: 'Happy birthday, Minh', date: '24 December' },
    sampleUrl: 'https://perlink.to/dashboard/new',
    hero: { src: 'https://perlink.to/images/email/welcome-hero.jpg', alt: 'A Perlink 3D room under a cherry tree', width: 1120, height: 588 },
    defaults: {
      en: {
        subject: 'The {{occasion}} is coming up on {{date}} 🎁',
        heading: 'Two weeks to go, {{name}}',
        body: 'Last time you made **{{site}}** for this day. It comes round again on **{{date}}**.\n\nA new site is a gift that takes a few minutes and is remembered for a long time:\n\n- Start from a theme made for the day\n- Add this year’s photos, a message or a song\n- Set a password or an opening time for the big reveal\n\n{{button}}\n\nHappy planning,\n**The Perlink team**',
        button: 'Make this year’s site',
        note: 'You asked for this reminder in your site’s settings. Turn it off there at any time.',
      },
      vi: {
        subject: 'Sắp đến {{occasion}} ngày {{date}} rồi 🎁',
        heading: 'Còn hai tuần nữa, {{name}} ơi',
        body: 'Lần trước bạn đã làm **{{site}}** cho ngày này. Năm nay nó lại đến vào **{{date}}**.\n\nMột trang mới là món quà làm trong vài phút mà được nhớ rất lâu:\n\n- Bắt đầu từ theme dành riêng cho dịp này\n- Thêm ảnh năm nay, lời nhắn hoặc một bài hát\n- Đặt mật khẩu hoặc giờ mở để tạo bất ngờ\n\n{{button}}\n\nChúc bạn chuẩn bị thật vui,\n**Đội ngũ Perlink**',
        button: 'Làm trang cho năm nay',
        note: 'Bạn đã bật lời nhắc này trong phần cài đặt trang. Có thể tắt ở đó bất cứ lúc nào.',
      },
      zh: {
        subject: '{{date}} 就是{{occasion}}了 🎁',
        heading: '{{name}}，还有两周',
        body: '上次你为这一天做了 **{{site}}**。今年它将在 **{{date}}** 再次到来。\n\n一个新网站，几分钟就能做好，却会被记很久：\n\n- 从为这个日子设计的主题开始\n- 加上今年的照片、一段话或一首歌\n- 设置密码或开放时间，留个惊喜\n\n{{button}}\n\n祝你准备顺利，\n**Perlink 团队**',
        button: '制作今年的网站',
        note: '这是你在网站设置中开启的提醒，可随时在那里关闭。',
      },
      ja: {
        subject: '{{date}}は{{occasion}}です 🎁',
        heading: '{{name}}さん、あと2週間です',
        body: '前回この日のために **{{site}}** を作りました。今年は **{{date}}** にまたやってきます。\n\n新しいサイトは数分で作れて、長く心に残る贈り物です。\n\n- この日のためのテーマから始める\n- 今年の写真やメッセージ、曲を加える\n- パスワードや公開時間を設定してサプライズに\n\n{{button}}\n\n準備を楽しんでください。\n**Perlink チーム**',
        button: '今年のサイトを作る',
        note: 'このリマインドはサイトの設定でオンにしたものです。いつでもそこでオフにできます。',
      },
      ko: {
        subject: '{{date}}, {{occasion}}이 다가와요 🎁',
        heading: '{{name}}님, 2주 남았어요',
        body: '지난번 이날을 위해 **{{site}}**을(를) 만드셨어요. 올해는 **{{date}}**에 다시 찾아와요.\n\n새 사이트는 몇 분이면 만들 수 있고 오래 기억되는 선물이에요.\n\n- 이날을 위한 테마로 시작하기\n- 올해의 사진, 메시지나 노래 추가하기\n- 비밀번호나 공개 시간을 정해 깜짝 공개하기\n\n{{button}}\n\n즐겁게 준비하세요,\n**Perlink 팀**',
        button: '올해 사이트 만들기',
        note: '사이트 설정에서 켜신 알림이에요. 언제든 그곳에서 끌 수 있어요.',
      },
    },
  },
  {
    id: 'form_request',
    name: 'New request',
    description: 'To a site owner when a visitor sends their contact or booking form.',
    audience: 'site owner',
    variables: { site: 'linh.studio', name: 'Minh Anh' },
    sampleUrl: 'https://perlink.to/dashboard',
    sampleRows: [['Name', 'Minh Anh'], ['Phone', '0901 234 567'], ['Date', '2026-12-24'], ['Message', 'Hi, is this date still free?']],
    defaults: {
      en: {
        subject: 'New request from {{name}} · perlink.to/{{site}}',
        heading: 'New request',
        body: 'Someone sent a request through your site **perlink.to/{{site}}**.',
        button: 'Open your inbox',
        note: 'You get this email because your Perlink site has a form. Reply to answer the visitor directly.',
      },
      vi: {
        subject: 'Yêu cầu mới từ {{name}} · perlink.to/{{site}}',
        heading: 'Yêu cầu mới',
        body: 'Có khách vừa gửi yêu cầu qua trang **perlink.to/{{site}}** của bạn.',
        button: 'Mở Hộp thư',
        note: 'Bạn nhận email này vì trang Perlink của bạn có form. Trả lời email để liên hệ trực tiếp với khách.',
      },
      zh: {
        subject: '来自 {{name}} 的新请求 · perlink.to/{{site}}',
        heading: '新请求',
        body: '有人通过你的网站 **perlink.to/{{site}}** 发来了一条请求。',
        button: '打开收件箱',
        note: '你收到这封邮件，是因为你的 Perlink 网站设有表单。直接回复即可联系访客。',
      },
      ja: {
        subject: '{{name}}さんから新しいお問い合わせ · perlink.to/{{site}}',
        heading: '新しいお問い合わせ',
        body: 'あなたのサイト **perlink.to/{{site}}** からお問い合わせが届きました。',
        button: '受信箱を開く',
        note: 'このメールは、あなたの Perlink サイトにフォームがあるためお送りしています。返信すると訪問者に直接連絡できます。',
      },
      ko: {
        subject: '{{name}}님의 새 요청 · perlink.to/{{site}}',
        heading: '새 요청',
        body: '내 사이트 **perlink.to/{{site}}**에서 새 요청이 도착했어요.',
        button: '받은편지함 열기',
        note: 'Perlink 사이트에 양식이 있어서 이 메일을 보내드렸어요. 답장하면 방문자에게 바로 연락할 수 있어요.',
      },
    },
  },
  {
    id: 'form_order',
    name: 'New order',
    description: 'To a site owner when a visitor places an order in their shop.',
    audience: 'site owner',
    variables: { site: 'linh.studio', code: 'A1B2C3', name: 'Minh Anh' },
    sampleUrl: 'https://perlink.to/dashboard',
    sampleRows: [['Order', 'A1B2C3'], ['Product', 'Handmade candle'], ['Quantity', '2'], ['Total', '240.000 ₫'], ['Payment', 'Bank transfer'], ['Name', 'Minh Anh'], ['Address', '12 Lê Lợi, Q.1']],
    defaults: {
      en: {
        subject: 'New order {{code}} · perlink.to/{{site}}',
        heading: 'New order {{code}}',
        body: 'You have a new order on **perlink.to/{{site}}**.',
        button: 'Open your inbox',
        note: 'You get this email because your Perlink site has a shop.',
      },
      vi: {
        subject: 'Đơn hàng mới {{code}} · perlink.to/{{site}}',
        heading: 'Đơn hàng mới {{code}}',
        body: 'Bạn có đơn hàng mới trên trang **perlink.to/{{site}}**.',
        button: 'Mở Hộp thư',
        note: 'Bạn nhận email này vì trang Perlink của bạn có cửa hàng.',
      },
      zh: {
        subject: '新订单 {{code}} · perlink.to/{{site}}',
        heading: '新订单 {{code}}',
        body: '你在 **perlink.to/{{site}}** 上有一笔新订单。',
        button: '打开收件箱',
        note: '你收到这封邮件，是因为你的 Perlink 网站开设了商店。',
      },
      ja: {
        subject: '新しい注文 {{code}} · perlink.to/{{site}}',
        heading: '新しい注文 {{code}}',
        body: '**perlink.to/{{site}}** に新しい注文が入りました。',
        button: '受信箱を開く',
        note: 'このメールは、あなたの Perlink サイトにショップがあるためお送りしています。',
      },
      ko: {
        subject: '새 주문 {{code}} · perlink.to/{{site}}',
        heading: '새 주문 {{code}}',
        body: '**perlink.to/{{site}}**에 새 주문이 들어왔어요.',
        button: '받은편지함 열기',
        note: 'Perlink 사이트에 상점이 있어서 이 메일을 보내드렸어요.',
      },
    },
  },
  {
    id: 'form_rsvp',
    name: 'Invitation reply (RSVP)',
    description: 'To a site owner when a guest answers their invitation.',
    audience: 'site owner',
    variables: { site: 'an-va-binh', name: 'Minh Anh' },
    sampleUrl: 'https://perlink.to/dashboard',
    sampleRows: [['Name', 'Minh Anh'], ['Coming', 'Yes'], ['Guests', '2'], ['Message', 'Congratulations!']],
    defaults: {
      en: {
        subject: '{{name}} replied to your invitation · perlink.to/{{site}}',
        heading: '{{name}} replied',
        body: 'A guest answered your invitation on **perlink.to/{{site}}**.',
        button: 'See all replies',
        note: 'You get this email because your Perlink invitation collects replies.',
      },
      vi: {
        subject: '{{name}} đã trả lời thiệp mời · perlink.to/{{site}}',
        heading: '{{name}} đã trả lời',
        body: 'Một khách mời vừa trả lời thiệp trên trang **perlink.to/{{site}}**.',
        button: 'Xem tất cả phản hồi',
        note: 'Bạn nhận email này vì thiệp mời Perlink của bạn đang nhận phản hồi.',
      },
      zh: {
        subject: '{{name}} 回复了你的邀请 · perlink.to/{{site}}',
        heading: '{{name}} 已回复',
        body: '有位来宾在 **perlink.to/{{site}}** 上回复了你的邀请。',
        button: '查看所有回复',
        note: '你收到这封邮件，是因为你的 Perlink 邀请函正在收集回复。',
      },
      ja: {
        subject: '{{name}}さんが招待状に返信しました · perlink.to/{{site}}',
        heading: '{{name}}さんから返信がありました',
        body: 'ゲストが **perlink.to/{{site}}** の招待状に返信しました。',
        button: 'すべての返信を見る',
        note: 'このメールは、あなたの Perlink 招待状で返信を受け付けているためお送りしています。',
      },
      ko: {
        subject: '{{name}}님이 초대에 답장했어요 · perlink.to/{{site}}',
        heading: '{{name}}님의 답장',
        body: '하객이 **perlink.to/{{site}}**의 초대장에 답장했어요.',
        button: '모든 답장 보기',
        note: 'Perlink 초대장에서 답장을 받고 있어서 이 메일을 보내드렸어요.',
      },
    },
  },
  {
    id: 'form_answer',
    name: 'Proposal answer',
    description: 'To a site owner when someone says yes on their proposal page.',
    audience: 'site owner',
    variables: { site: 'will-you' },
    sampleUrl: 'https://perlink.to/dashboard',
    sampleRows: [['Message', 'Yes, of course! ❤️']],
    defaults: {
      en: {
        subject: '💘 Someone said yes · perlink.to/{{site}}',
        heading: '💘 They said yes',
        body: 'Someone just answered on **perlink.to/{{site}}**.',
        button: 'Open your inbox',
        note: 'You get this email because your Perlink page has a question.',
      },
      vi: {
        subject: '💘 Người ấy đã đồng ý · perlink.to/{{site}}',
        heading: '💘 Người ấy đã đồng ý',
        body: 'Có người vừa trả lời trên trang **perlink.to/{{site}}**.',
        button: 'Mở Hộp thư',
        note: 'Bạn nhận email này vì trang Perlink của bạn có câu hỏi.',
      },
      zh: {
        subject: '💘 对方答应了 · perlink.to/{{site}}',
        heading: '💘 对方答应了',
        body: '有人刚刚在 **perlink.to/{{site}}** 上作出了回答。',
        button: '打开收件箱',
        note: '你收到这封邮件，是因为你的 Perlink 页面设置了一个问题。',
      },
      ja: {
        subject: '💘 「はい」の返事が届きました · perlink.to/{{site}}',
        heading: '💘 「はい」の返事が届きました',
        body: '**perlink.to/{{site}}** に回答がありました。',
        button: '受信箱を開く',
        note: 'このメールは、あなたの Perlink ページに質問があるためお送りしています。',
      },
      ko: {
        subject: '💘 상대방이 수락했어요 · perlink.to/{{site}}',
        heading: '💘 상대방이 수락했어요',
        body: '방금 누군가 **perlink.to/{{site}}**에서 답했어요.',
        button: '받은편지함 열기',
        note: 'Perlink 페이지에 질문이 있어서 이 메일을 보내드렸어요.',
      },
    },
  },
  {
    id: 'report',
    name: 'Site reported',
    description: 'To the admin when a visitor reports a site.',
    audience: 'admin',
    variables: { site: 'some-site', reason: 'spam' },
    sampleUrl: 'https://perlink.to/superadmin/reports',
    sampleRows: [['Site', 'perlink.to/some-site'], ['Reason', 'spam'], ['Details', 'Sends people to a fake shop']],
    defaults: {
      en: {
        subject: 'Report: perlink.to/{{site}} ({{reason}})',
        heading: 'A site was reported',
        body: 'A visitor reported **perlink.to/{{site}}** for **{{reason}}**.',
        button: 'Review reports',
        note: 'Reply to write to the visitor, when they left an email.',
      },
      vi: {
        subject: 'Báo cáo: perlink.to/{{site}} ({{reason}})',
        heading: 'Có trang bị báo cáo',
        body: 'Một khách đã báo cáo trang **perlink.to/{{site}}** vì **{{reason}}**.',
        button: 'Xem báo cáo',
        note: 'Trả lời email để liên hệ người báo cáo, nếu họ để lại email.',
      },
      zh: {
        subject: '举报：perlink.to/{{site}}（{{reason}}）',
        heading: '有网站被举报',
        body: '一位访客以 **{{reason}}** 为由举报了 **perlink.to/{{site}}**。',
        button: '查看举报',
        note: '如果访客留下了邮箱，直接回复即可联系对方。',
      },
      ja: {
        subject: '通報：perlink.to/{{site}}（{{reason}}）',
        heading: 'サイトが通報されました',
        body: '訪問者が **perlink.to/{{site}}** を **{{reason}}** として通報しました。',
        button: '通報を確認する',
        note: '訪問者がメールアドレスを残している場合は、返信して連絡できます。',
      },
      ko: {
        subject: '신고: perlink.to/{{site}} ({{reason}})',
        heading: '사이트가 신고되었어요',
        body: '방문자가 **{{reason}}** 사유로 **perlink.to/{{site}}** 사이트를 신고했어요.',
        button: '신고 검토하기',
        note: '방문자가 이메일을 남겼다면 답장으로 연락할 수 있어요.',
      },
    },
  },
  {
    id: 'policy_notice',
    name: 'Content against the Terms',
    description: 'To a site owner when the weekly content scan finds links or wording against Section 4 of the Terms. They have 2 days to remove it before it is hidden.',
    audience: 'site owner',
    variables: { name: 'Linh', site: 'Linh’s blog', items: '- perlink.to/linh: links to example.com', deadline: 'Dec 18, 2026, 9:00 AM (GMT+7)', days: '2' },
    sampleUrl: 'https://perlink.to/dashboard',
    defaults: {
      en: {
        subject: 'Action needed: content on your Perlink site breaks our Terms',
        heading: 'Please remove this within {{days}} days',
        body: 'Hi {{name}},\n\nOur weekly check found content on your Perlink site that breaks Section 4 of our Terms of Service (adult or illegal services, and links to them):\n\n{{items}}\n\nPlease remove these links or this wording and publish again before **{{deadline}}**. Your account and the rest of your site stay as they are.\n\nIf it’s still live after that, we’ll hide it automatically, and you’ll need to contact us to get it back.\n\n{{button}}',
        button: 'Open your dashboard',
        note: 'Think this is a mistake? Reply to this email and we’ll take a look.',
      },
      vi: {
        subject: 'Cần xử lý: nội dung trên trang Perlink của bạn vi phạm Điều khoản',
        heading: 'Vui lòng gỡ trong {{days}} ngày',
        body: 'Chào {{name}},\n\nĐợt kiểm tra hằng tuần phát hiện nội dung trên trang Perlink của bạn vi phạm Mục 4 Điều khoản dịch vụ (dịch vụ người lớn, dịch vụ phi pháp và link dẫn tới chúng):\n\n{{items}}\n\nVui lòng gỡ các link hoặc nội dung này và đăng lại trước **{{deadline}}**. Tài khoản và phần còn lại của trang vẫn giữ nguyên.\n\nQuá hạn mà nội dung vẫn còn, hệ thống sẽ tự động ẩn và bạn cần liên hệ với chúng tôi để mở lại.\n\n{{button}}',
        button: 'Mở trang quản lý',
        note: 'Nếu bạn cho rằng chúng tôi nhầm, hãy trả lời email này để chúng tôi xem lại.',
      },
      zh: {
        subject: '需要处理：你的 Perlink 网站内容违反了服务条款',
        heading: '请在 {{days}} 天内删除',
        body: '{{name}}，你好：\n\n我们的每周检查发现你的 Perlink 网站上有违反服务条款第 4 条的内容（成人或违法服务，以及指向它们的链接）：\n\n{{items}}\n\n请在 **{{deadline}}** 之前删除这些链接或内容并重新发布。你的账户和网站的其他部分保持不变。\n\n到期后如果内容仍在，系统会自动将其隐藏，你需要联系我们才能恢复。\n\n{{button}}',
        button: '打开控制台',
        note: '如果你认为我们判断有误，直接回复这封邮件，我们会重新查看。',
      },
      ja: {
        subject: '対応のお願い：Perlink サイトの内容が利用規約に違反しています',
        heading: '{{days}} 日以内に削除してください',
        body: '{{name}} さん\n\n毎週のチェックで、あなたの Perlink サイトに利用規約第 4 条（成人向け・違法なサービスおよびそれらへのリンク）に違反する内容が見つかりました：\n\n{{items}}\n\n**{{deadline}}** までにこれらのリンクや表現を削除し、もう一度公開してください。アカウントとサイトのほかの部分はそのままです。\n\n期限を過ぎても残っている場合は自動的に非表示になり、元に戻すにはお問い合わせが必要です。\n\n{{button}}',
        button: 'ダッシュボードを開く',
        note: '誤りだと思われる場合は、このメールに返信してください。確認します。',
      },
      ko: {
        subject: '조치 필요: Perlink 사이트의 내용이 이용약관을 위반합니다',
        heading: '{{days}}일 안에 삭제해 주세요',
        body: '{{name}}님, 안녕하세요.\n\n주간 점검에서 Perlink 사이트에 이용약관 제4조(성인·불법 서비스 및 해당 링크)를 위반하는 내용이 발견되었어요:\n\n{{items}}\n\n**{{deadline}}** 전까지 해당 링크나 문구를 삭제하고 다시 게시해 주세요. 계정과 사이트의 나머지 부분은 그대로 유지돼요.\n\n기한이 지나도 남아 있으면 자동으로 숨김 처리되며, 복구하려면 저희에게 문의하셔야 해요.\n\n{{button}}',
        button: '대시보드 열기',
        note: '잘못된 판단이라고 생각되면 이 메일에 답장해 주세요. 다시 확인할게요.',
      },
    },
  },
  {
    id: 'policy_hidden',
    name: 'Content hidden',
    description: 'To a site owner when content the scan flagged was still live after the 2-day deadline and has been hidden. Only an admin can restore it.',
    audience: 'site owner',
    variables: { name: 'Linh', site: 'perlink.to/linh', items: '- perlink.to/linh' },
    sampleUrl: 'https://perlink.to/dashboard?support=1',
    defaults: {
      en: {
        subject: 'Your Perlink content has been hidden',
        heading: 'Content hidden',
        body: 'Hi {{name}},\n\nThe content we wrote to you about was still live after the deadline, so we’ve hidden it:\n\n{{items}}\n\nIt can’t be published again until we review it. To get it back, remove the links or wording against our Terms, then contact us.\n\n{{button}}',
        button: 'Contact support',
        note: 'You can also reply to this email.',
      },
      vi: {
        subject: 'Nội dung trên Perlink của bạn đã bị ẩn',
        heading: 'Nội dung đã bị ẩn',
        body: 'Chào {{name}},\n\nNội dung chúng tôi đã báo trước đó vẫn còn sau hạn chót, nên đã bị ẩn:\n\n{{items}}\n\nNội dung này không thể đăng lại cho tới khi chúng tôi xem xét. Để mở lại, bạn hãy gỡ các link hoặc nội dung vi phạm Điều khoản, rồi liên hệ với chúng tôi.\n\n{{button}}',
        button: 'Liên hệ hỗ trợ',
        note: 'Bạn cũng có thể trả lời email này.',
      },
      zh: {
        subject: '你在 Perlink 上的内容已被隐藏',
        heading: '内容已隐藏',
        body: '{{name}}，你好：\n\n我们之前通知你的内容在期限后仍然在线，因此已被隐藏：\n\n{{items}}\n\n在我们审核之前，它无法再次发布。如需恢复，请删除违反条款的链接或内容，然后联系我们。\n\n{{button}}',
        button: '联系客服',
        note: '你也可以直接回复这封邮件。',
      },
      ja: {
        subject: 'Perlink のコンテンツが非表示になりました',
        heading: 'コンテンツを非表示にしました',
        body: '{{name}} さん\n\nお知らせした内容が期限を過ぎても公開されていたため、非表示にしました：\n\n{{items}}\n\n確認が終わるまで再公開はできません。元に戻すには、規約に違反するリンクや表現を削除してから、お問い合わせください。\n\n{{button}}',
        button: 'サポートに連絡',
        note: 'このメールに返信していただいても大丈夫です。',
      },
      ko: {
        subject: 'Perlink 콘텐츠가 숨김 처리되었어요',
        heading: '콘텐츠가 숨겨졌어요',
        body: '{{name}}님, 안녕하세요.\n\n안내드린 내용이 기한 이후에도 게시되어 있어 숨김 처리했어요:\n\n{{items}}\n\n검토가 끝나기 전까지는 다시 게시할 수 없어요. 복구하려면 약관을 위반하는 링크나 문구를 삭제한 뒤 저희에게 문의해 주세요.\n\n{{button}}',
        button: '고객지원 문의',
        note: '이 메일에 답장하셔도 돼요.',
      },
    },
  },
]

export interface EmailLayout {
  /** Button and accent colour */
  accent: string
  /** Line above the address in the footer */
  footer: Record<AppLanguage, string>
}

export const DEFAULT_LAYOUT: EmailLayout = {
  accent: '#0066d6',
  footer: {
    en: 'Perlink: personal websites and 3D worlds.',
    vi: 'Perlink: website cá nhân và thế giới 3D.',
    zh: 'Perlink：个人网站与 3D 世界。',
    ja: 'Perlink：個人サイトと 3D の世界。',
    ko: 'Perlink: 개인 웹사이트와 3D 세계.',
  },
}

/** The way out, under tips and offers (utils/nudges): a lead-in and the link's words */
export const UNSUBSCRIBE_WORDS: Record<AppLanguage, { lead: string; link: string }> = {
  en: { lead: 'Don’t want tips and offers from Perlink?', link: 'Unsubscribe' },
  vi: { lead: 'Không muốn nhận gợi ý và ưu đãi từ Perlink?', link: 'Huỷ đăng ký' },
  zh: { lead: '不想再收到 Perlink 的建议和优惠？', link: '退订' },
  ja: { lead: 'Perlink からのヒントやご案内が不要な場合は', link: '配信停止' },
  ko: { lead: 'Perlink의 팁과 혜택 메일을 그만 받고 싶으신가요?', link: '수신 거부' },
}

const templateKey = (id: string) => `email_template:${id}`
const LAYOUT_KEY = 'email_layout'

async function readSetting<T>(event: H3Event, key: string): Promise<Partial<T> | null> {
  try {
    const row = await getDB(event).prepare('SELECT value FROM app_settings WHERE key = ?').bind(key).first<{ value: string }>()
    return row ? JSON.parse(row.value) : null
  } catch {
    return null
  }
}

async function writeSetting(event: H3Event, key: string, value: unknown | null) {
  const db = getDB(event)
  if (value === null) {
    await db.prepare('DELETE FROM app_settings WHERE key = ?').bind(key).run()
    return
  }
  await db
    .prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`)
    .bind(key, JSON.stringify(value))
    .run()
}

export const templateDef = (id: string) => EMAIL_TEMPLATES.find(t => t.id === id)

/** The saved words of a template (only what was changed), by language */
export const getTemplateOverrides = (event: H3Event, id: string) =>
  readSetting<Record<AppLanguage, Partial<TemplateWords>>>(event, templateKey(id))

export const saveTemplateOverrides = (event: H3Event, id: string, value: Partial<Record<AppLanguage, Partial<TemplateWords>>> | null) =>
  writeSetting(event, templateKey(id), value)

export async function getTemplateWords(event: H3Event, id: string, lang: AppLanguage): Promise<TemplateWords> {
  const def = templateDef(id)
  if (!def) throw new Error(`Unknown email template ${id}`)
  const saved = (await getTemplateOverrides(event, id))?.[lang] ?? {}
  return { ...def.defaults[lang], ...saved }
}

export async function getLayout(event: H3Event): Promise<EmailLayout> {
  const saved = await readSetting<EmailLayout>(event, LAYOUT_KEY)
  return {
    accent: isColour(saved?.accent) ? saved!.accent! : DEFAULT_LAYOUT.accent,
    // Saved layouts from before a language was added don't have its footer yet
    footer: { ...DEFAULT_LAYOUT.footer, ...Object.fromEntries(Object.entries(saved?.footer ?? {}).filter(([, text]) => typeof text === 'string')) },
  }
}

export const saveLayout = (event: H3Event, value: EmailLayout | null) => writeSetting(event, LAYOUT_KEY, value)

export const isColour = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

/** {{variable}} → its value (the raw text; escaping happens when rendering) */
export const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => (key === 'button' ? match : vars[key] ?? ''))

/** Where {{button}} sits on a line of its own, the button goes; otherwise after the message */
const BUTTON_SLOT = '<!--perlink-button-->'

/** Plain text with paragraphs, lists and **bold** → email HTML */
export function textToHtml(text: string, opts: { color?: string; accent?: string } = {}) {
  const color = opts.color ?? '#3a3631'
  const accent = opts.accent ?? DEFAULT_LAYOUT.accent
  const inline = (line: string) => escapeHtml(line)
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#0c0b0a;font-weight:600">$1</strong>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0066d6">$1</a>')
  return text.trim().split(/\n{2,}/).map((block) => {
    if (/^\s*\{\{\s*button\s*\}\}\s*$/.test(block)) return BUTTON_SLOT
    const lines = block.split('\n')
    if (lines.every(line => /^\s*\d+[.)]\s+/.test(line))) {
      // Steps: a number in an accent circle beside each line
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px">${lines.map((line, i) => `<tr>
<td width="44" valign="top" style="padding:0 0 14px;width:44px"><div style="width:30px;height:30px;line-height:30px;border-radius:15px;background:${accent};color:#ffffff;font-size:14px;font-weight:700;text-align:center">${i + 1}</div></td>
<td valign="top" style="padding:4px 0 14px;color:${color};font-size:15px;line-height:1.55">${inline(line.replace(/^\s*\d+[.)]\s+/, ''))}</td>
</tr>`).join('')}</table>`
    }
    if (lines.every(line => /^\s*[-•]\s+/.test(line))) {
      return `<ul style="margin:0 0 16px;padding-left:22px;color:${color}">${lines.map(line => `<li style="margin:0 0 8px;padding-left:4px">${inline(line.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`
    }
    return `<p style="margin:0 0 16px;color:${color}">${lines.map(inline).join('<br>')}</p>`
  }).join('')
}

/** Plain-text version of the same words (bold marks removed) */
const textOnly = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^\s*\{\{\s*button\s*\}\}\s*$/gm, '').replace(/\n{3,}/g, '\n\n').trim()

/** Form details or an order in the card: each label small above its value,
 *  so it reads well at any width (no side-by-side columns to squeeze) */
export function detailsTable(rows: [string, string][]) {
  if (!rows.length) return ''
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;border-collapse:separate;background:#f8f6f3;border-radius:14px">
${rows.map(([label, value], i) => `<tr><td style="padding:12px 16px;${i ? 'border-top:1px solid #ece8e2;' : ''}">
<div style="font-size:12px;line-height:1.4;color:#8a837b;margin:0 0 2px">${escapeHtml(label)}</div>
<div style="font-size:15px;line-height:1.5;color:#0c0b0a;white-space:pre-line;word-break:normal;overflow-wrap:break-word">${escapeHtml(value)}</div>
</td></tr>`).join('\n')}
</table>`
}

const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif`

/** The branded email around some content */
export function renderLayout(opts: {
  layout: EmailLayout
  lang: AppLanguage
  title: string
  /** Inbox preview line */
  preheader?: string
  heading?: string
  hero?: { src: string; alt: string; width: number; height: number }
  bodyHtml: string
  button?: { label: string; url: string }
  note?: string
  /** A link to stop tips and offers, shown in the footer */
  unsubscribeUrl?: string
}) {
  const { layout, lang } = opts
  const unsubscribe = opts.unsubscribeUrl
    ? `<br>${escapeHtml(UNSUBSCRIBE_WORDS[lang].lead)} <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#9b948c;text-decoration:underline">${escapeHtml(UNSUBSCRIBE_WORDS[lang].link)}</a>`
    : ''
  const accent = layout.accent
  const button = opts.button?.label && opts.button.url
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="border-radius:999px;background:${accent}">
<a href="${escapeHtml(opts.button.url)}" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${escapeHtml(opts.button.label)}</a>
</td></tr></table>`
    : ''
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(opts.title)}</title>
<style>
@media only screen and (max-width:480px){
  .pl-outer{padding:20px 10px !important}
  .pl-card{padding:26px 20px !important;border-radius:16px !important}
  .pl-h1{font-size:21px !important}
}
</style></head>
<body style="margin:0;padding:0;background:#f3f1ee;-webkit-text-size-adjust:100%">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(opts.preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1ee"><tr><td align="center" class="pl-outer" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px">
<a href="https://perlink.to" style="text-decoration:none"><img src="https://perlink.to/web-app-manifest-192x192.png" width="32" height="32" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:8px"><span style="display:inline-block;vertical-align:middle;margin-left:10px;font-family:${FONT};font-size:21px;font-weight:700;letter-spacing:-0.03em;color:#0c0b0a"><span style="color:${accent}">per</span>link</span></a>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e8e4de;border-radius:20px;font-family:${FONT};font-size:15px;line-height:1.6;color:#3a3631">
${opts.hero ? `<img src="${escapeHtml(opts.hero.src)}" width="558" alt="${escapeHtml(opts.hero.alt)}" style="display:block;width:100%;max-width:558px;height:auto;border:0;border-radius:19px 19px 0 0">` : ''}
<div class="pl-card" style="padding:${opts.hero ? '30px' : '34px'} 30px 34px">
${opts.heading ? `<h1 class="pl-h1" style="margin:0 0 18px;font-family:${FONT};font-size:23px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:#0c0b0a">${escapeHtml(opts.heading)}</h1>` : ''}
${opts.bodyHtml.includes(BUTTON_SLOT) ? opts.bodyHtml.replace(BUTTON_SLOT, button) : `${opts.bodyHtml}\n${button}`}
${opts.note ? `<p style="margin:8px 0 0;padding-top:18px;border-top:1px solid #efebe6;font-size:13px;line-height:1.55;color:#8a837b">${escapeHtml(opts.note)}</p>` : ''}
</div>
</td></tr>
<tr><td style="padding:22px 8px 0;text-align:center;font-family:${FONT};font-size:12px;line-height:1.6;color:#9b948c">
${escapeHtml(layout.footer[lang] ?? DEFAULT_LAYOUT.footer[lang])}<br>
<a href="https://perlink.to" style="color:#9b948c;text-decoration:underline">perlink.to</a> · <a href="mailto:support@perlink.to" style="color:#9b948c;text-decoration:underline">support@perlink.to</a>${unsubscribe}
</td></tr>
</table>
</td></tr></table>
</body></html>`
}

/** Subject, HTML and text of a template, with its saved words and the layout */
export async function renderTemplate(event: H3Event, id: string, lang: AppLanguage, opts: {
  vars: Record<string, string>
  buttonUrl?: string
  rows?: [string, string][]
  /** Words to use instead of the saved ones (the editor's preview) */
  words?: Partial<TemplateWords>
  layout?: EmailLayout
  /** Tips and offers carry a way out (utils/unsubscribe) */
  unsubscribeUrl?: string
}) {
  const words = { ...(await getTemplateWords(event, id, lang)), ...(opts.words ?? {}) }
  const layout = opts.layout ?? await getLayout(event)
  const subject = fill(words.subject, opts.vars).trim()
  const heading = fill(words.heading, opts.vars).trim()
  const body = fill(words.body, opts.vars)
  const note = fill(words.note, opts.vars).trim()
  const buttonLabel = fill(words.button, opts.vars).trim()
  const rows = opts.rows ?? []

  const html = renderLayout({
    layout,
    lang,
    title: subject,
    preheader: textOnly(body).split('\n').find(Boolean)?.slice(0, 140),
    heading: heading || undefined,
    hero: templateDef(id)?.hero,
    bodyHtml: textToHtml(body, { accent: layout.accent }) + detailsTable(rows),
    button: opts.buttonUrl && buttonLabel ? { label: buttonLabel, url: opts.buttonUrl } : undefined,
    note: note || undefined,
    unsubscribeUrl: opts.unsubscribeUrl,
  })
  const text = [
    heading,
    textOnly(body),
    rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    opts.buttonUrl && buttonLabel ? `${buttonLabel}: ${opts.buttonUrl}` : '',
    note,
    opts.unsubscribeUrl ? `${UNSUBSCRIBE_WORDS[lang].lead} ${UNSUBSCRIBE_WORDS[lang].link}: ${opts.unsubscribeUrl}` : '',
  ].filter(Boolean).join('\n\n')
  return { subject, html, text }
}
