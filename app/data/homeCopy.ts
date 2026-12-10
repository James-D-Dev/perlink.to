import type { MarketingLang } from './marketingCopy'

// Words for the parts of the home page added after lit.link and Linktree
// (docs/marketing/segments-dev-spec.md, P8): the headline's changing word,
// the hero's sample person, sharing, stats, plans on features, editing on a
// phone and /showcase. Kept apart from marketingCopy so each part reads on
// its own. Only true claims: no user counts, no press, no reviews; every
// person, name and number shown is labelled as a sample or an example.

export interface HomeCopy {
  headline: {
    /** "A personal website for {word}", split around the word */
    before: string
    after: string
    /** The audiences the word cycles through (the first is what search engines read) */
    words: string[]
    /** All of them in one phrase, for screen readers */
    all: string
  }
  person: {
    sample: string
    job: string
    links: [string, string, string]
    page: string
    room: string
    switchLabel: string
    roomCaption: string
    pageAlt: string
    roomAlt: string
  }
  /** "Sample: Mia Laurent, product designer" under a template */
  sampleOf: (name: string, job: string) => string
  /** What the sample person or place of each template does */
  jobs: Record<string, string>
  claimBand: {
    templates: { title: string; text: string }
    worlds: { title: string; text: string }
  }
  share: {
    eyebrow: string
    title: string
    description: string
    points: { title: string; text: string }[]
    sheetTitle: string
    copy: string
    native: string
    qrCta: string
    qrCaption: string
    sample: string
  }
  stats: {
    eyebrow: string
    title: string
    description: string
    example: string
    period: string
    views: string
    visitors: string
    clicks: string
    linksTitle: string
    links: [string, string, string, string]
    sourcesTitle: string
    sources: [string, string, string, string]
    note: string
  }
  features: {
    eyebrow: string
    title: string
    description: string
    free: string
    /** "Plus" → "With Plus" */
    plan: (plan: string) => string
    items: Record<'domain' | 'password' | 'shop' | 'stats' | 'qr' | 'forms', { title: string; text: string }>
    pricing: string
  }
  mobile: {
    eyebrow: string
    title: string
    text: string
    points: string[]
    mockAlt: string
    tabs: [string, string, string]
    blocks: [string, string, string, string]
    publish: string
    add: string
  }
  showcase: {
    metaTitle: string
    metaDescription: string
    eyebrow: string
    title: string
    description: string
    emptyTitle: string
    emptyText: string
    howTitle: string
    how: string[]
    start: string
    visit: string
    room: string
    note: string
  }
}

const en: HomeCopy = {
  headline: {
    before: 'A personal website for ',
    after: '',
    words: ['creators', 'cafés', 'couples', 'artists'],
    all: 'creators, cafés, couples and artists',
  },
  person: {
    sample: 'Sample',
    job: 'Product designer',
    links: ['Portfolio', 'Latest project', 'Book a call'],
    page: 'Page',
    room: '3D room',
    switchLabel: 'Show the page or its 3D room',
    roomCaption: 'The same page, as a room to walk around',
    pageAlt: 'A sample Perlink page for Mia Laurent, a product designer',
    roomAlt: 'The same page as a Perlink 3D room in a sakura garden',
  },
  sampleOf: (name, job) => `Sample: ${name}, ${job.toLowerCase()}`,
  jobs: {
    'personal': 'Product designer',
    'restaurant': 'Family restaurant',
    'hotel': 'Homestay by the sea',
    'cafe': 'Coffee and cakes',
    'creator': 'Illustrator',
    'link-in-bio': 'Content creator',
    'services': 'Photographer',
    'event': 'Getting married',
  },
  claimBand: {
    templates: { title: 'Found one that fits?', text: 'Claim your address first, then pick the template.' },
    worlds: { title: 'Want a room of your own?', text: 'Every site comes with a 3D room. Start with your name.' },
  },
  share: {
    eyebrow: 'Sharing',
    title: 'Share it where your people already chat',
    description: 'Your page goes out in the apps people use where you live, and on paper.',
    points: [
      { title: 'Zalo, LINE, KakaoTalk', text: 'The share sheet puts the apps used in your language first, next to Facebook, WhatsApp, Telegram and X.' },
      { title: 'A QR card to print', text: 'Download a card with your name, a line like “Scan for the menu” and the QR code, sharp enough for tables and windows.' },
      { title: 'One short link', text: 'perlink.to/yourname fits in a bio, on a receipt or in a message.' },
    ],
    sheetTitle: 'Share your page',
    copy: 'Copy',
    native: 'More apps',
    qrCta: 'Scan to see my page',
    qrCaption: 'perlink.to/yourname',
    sample: 'Sample',
  },
  stats: {
    eyebrow: 'Stats',
    title: 'See who visits and what they tap',
    description: 'Every page counts its visits, and every link its taps. Free plans keep 30 days of them.',
    example: 'Example numbers',
    period: 'Last 7 days',
    views: 'Page views',
    visitors: 'Visitors',
    clicks: 'Link taps',
    linksTitle: 'Taps per link',
    links: ['Book a table', 'Menu', 'Instagram', 'Directions'],
    sourcesTitle: 'Where visitors came from',
    sources: ['Instagram', 'QR code', 'Zalo', 'Google'],
    note: 'Made-up numbers to show the layout, not real results.',
  },
  features: {
    eyebrow: 'Features',
    title: 'Free to start, more when you need it',
    description: 'Most of Perlink is free. A few things come with a plan, and each one says which.',
    free: 'Free',
    plan: plan => `With ${plan}`,
    items: {
      domain: { title: 'Your own domain', text: 'Show your site at yourname.com instead of perlink.to/yourname.' },
      password: { title: 'Password and opening time', text: 'Keep a page private, or have it open at a set time, like a surprise.' },
      shop: { title: 'Shop and orders', text: 'List products with an Order button for free; follow each order from new to shipped with Starter.' },
      stats: { title: 'Stats per page and link', text: 'Visits, where they came from and what people tapped.' },
      qr: { title: 'QR card', text: 'A printable card with your QR code and a line of your own.' },
      forms: { title: 'Bookings and messages', text: 'Booking and contact forms that land in your inbox.' },
    },
    pricing: 'Compare plans',
  },
  mobile: {
    eyebrow: 'On your phone',
    title: 'Edit everything from your phone',
    text: 'The whole editor works on a phone: change a price on the way to work, add tonight’s photo, publish in one tap.',
    points: ['Tap any part of your page to edit it', 'Drag blocks to reorder them', 'Publish when you’re ready'],
    mockAlt: 'The Perlink editor on a phone',
    tabs: ['Content', 'Header', 'Design'],
    blocks: ['Links', 'Menu', 'Opening hours', 'Photo album'],
    publish: 'Publish',
    add: 'Add a block',
  },
  showcase: {
    metaTitle: 'Showcase: pages made with Perlink',
    metaDescription: 'Personal websites, menus and portfolios made with Perlink, listed by their owners.',
    eyebrow: 'Showcase',
    title: 'Pages made with Perlink',
    description: 'Real pages, listed here by the people who made them. Owners choose to be on this page in their site’s settings, and can leave it any time.',
    emptyTitle: 'Nothing here yet',
    emptyText: 'This page only lists sites whose owners said yes, and nobody has been listed yet. Yours could be the first.',
    howTitle: 'How to get listed',
    how: ['Make your page and publish it', 'Open your site’s Settings', 'Turn on “Show on perlink.to/showcase”'],
    start: 'Make your page',
    visit: 'Visit',
    room: '3D room',
    note: 'Sites with a password, not yet published or still showing template samples are not listed.',
  },
}

const vi: HomeCopy = {
  headline: {
    before: 'Trang web cá nhân cho ',
    after: '',
    words: ['nhà sáng tạo', 'quán cà phê', 'cặp đôi', 'nghệ sĩ'],
    all: 'nhà sáng tạo, quán cà phê, cặp đôi và nghệ sĩ',
  },
  person: {
    sample: 'Mẫu',
    job: 'Nhà thiết kế sản phẩm',
    links: ['Hồ sơ năng lực', 'Dự án mới nhất', 'Đặt lịch gọi'],
    page: 'Trang',
    room: 'Phòng 3D',
    switchLabel: 'Xem trang hoặc phòng 3D của nó',
    roomCaption: 'Cùng trang đó, thành một căn phòng để dạo quanh',
    pageAlt: 'Trang Perlink mẫu của Mia Laurent, nhà thiết kế sản phẩm',
    roomAlt: 'Cùng trang đó thành phòng 3D trên Perlink giữa vườn anh đào',
  },
  sampleOf: (name, job) => `Mẫu: ${name}, ${job.toLowerCase()}`,
  jobs: {
    'personal': 'Nhà thiết kế sản phẩm',
    'restaurant': 'Nhà hàng gia đình',
    'hotel': 'Homestay gần biển',
    'cafe': 'Cà phê và bánh ngọt',
    'creator': 'Họa sĩ minh họa',
    'link-in-bio': 'Nhà sáng tạo nội dung',
    'services': 'Nhiếp ảnh gia',
    'event': 'Sắp cưới',
  },
  claimBand: {
    templates: { title: 'Thấy mẫu ưng ý rồi?', text: 'Giữ địa chỉ của bạn trước, rồi chọn mẫu sau.' },
    worlds: { title: 'Muốn có căn phòng của riêng mình?', text: 'Trang nào cũng kèm một phòng 3D. Bắt đầu bằng tên của bạn.' },
  },
  share: {
    eyebrow: 'Chia sẻ',
    title: 'Gửi đi ở nơi mọi người vẫn nhắn tin',
    description: 'Trang của bạn được gửi qua các ứng dụng quen thuộc nơi bạn sống, và cả trên giấy.',
    points: [
      { title: 'Zalo, LINE, KakaoTalk', text: 'Bảng chia sẻ đưa các ứng dụng hợp với ngôn ngữ của bạn lên đầu, cạnh Facebook, WhatsApp, Telegram và X.' },
      { title: 'Thẻ QR để in', text: 'Tải về một thẻ có tên bạn, một dòng như “Quét để xem thực đơn” và mã QR, đủ nét để đặt trên bàn hay dán cửa kính.' },
      { title: 'Một đường link ngắn', text: 'perlink.to/tên-bạn vừa trong bio, trên hóa đơn hay trong tin nhắn.' },
    ],
    sheetTitle: 'Chia sẻ trang của bạn',
    copy: 'Sao chép',
    native: 'Ứng dụng khác',
    qrCta: 'Quét để xem trang của tôi',
    qrCaption: 'perlink.to/ten-cua-ban',
    sample: 'Mẫu',
  },
  stats: {
    eyebrow: 'Thống kê',
    title: 'Biết ai ghé xem và họ bấm vào đâu',
    description: 'Mỗi trang đếm lượt xem, mỗi link đếm lượt bấm. Gói miễn phí giữ số liệu 30 ngày.',
    example: 'Số liệu ví dụ',
    period: '7 ngày qua',
    views: 'Lượt xem trang',
    visitors: 'Người xem',
    clicks: 'Lượt bấm link',
    linksTitle: 'Lượt bấm theo link',
    links: ['Đặt bàn', 'Thực đơn', 'Instagram', 'Chỉ đường'],
    sourcesTitle: 'Khách đến từ đâu',
    sources: ['Instagram', 'Mã QR', 'Zalo', 'Google'],
    note: 'Số liệu minh họa để thấy cách trình bày, không phải kết quả thật.',
  },
  features: {
    eyebrow: 'Tính năng',
    title: 'Miễn phí để bắt đầu, thêm khi bạn cần',
    description: 'Phần lớn Perlink là miễn phí. Vài thứ đi kèm gói trả phí, và thẻ nào cũng ghi rõ gói nào.',
    free: 'Miễn phí',
    plan: plan => `Gói ${plan}`,
    items: {
      domain: { title: 'Tên miền riêng', text: 'Trang của bạn ở tenban.com thay vì perlink.to/tên-bạn.' },
      password: { title: 'Mật khẩu và giờ mở trang', text: 'Giữ trang riêng tư, hoặc cho trang tự mở vào giờ đã hẹn, như một bất ngờ.' },
      shop: { title: 'Cửa hàng và đơn hàng', text: 'Đăng sản phẩm có nút Đặt hàng miễn phí; theo dõi từng đơn từ mới đến đã giao với gói Starter.' },
      stats: { title: 'Thống kê theo trang và link', text: 'Lượt xem, khách đến từ đâu và họ bấm vào gì.' },
      qr: { title: 'Thẻ QR', text: 'Thẻ in được có mã QR và một dòng chữ của riêng bạn.' },
      forms: { title: 'Đặt chỗ và lời nhắn', text: 'Form đặt chỗ và liên hệ, gửi thẳng vào Hộp thư của bạn.' },
    },
    pricing: 'So sánh các gói',
  },
  mobile: {
    eyebrow: 'Trên điện thoại',
    title: 'Sửa mọi thứ ngay trên điện thoại',
    text: 'Toàn bộ trình chỉnh sửa chạy trên điện thoại: đổi giá trên đường đi làm, thêm ảnh tối nay, đăng bằng một chạm.',
    points: ['Chạm vào bất kỳ phần nào của trang để sửa', 'Kéo các khối để đổi thứ tự', 'Đăng khi bạn đã sẵn sàng'],
    mockAlt: 'Trình chỉnh sửa Perlink trên điện thoại',
    tabs: ['Nội dung', 'Đầu trang', 'Giao diện'],
    blocks: ['Liên kết', 'Thực đơn', 'Giờ mở cửa', 'Album ảnh'],
    publish: 'Đăng',
    add: 'Thêm khối',
  },
  showcase: {
    metaTitle: 'Showcase: các trang làm bằng Perlink',
    metaDescription: 'Trang web cá nhân, thực đơn và portfolio làm bằng Perlink, do chính chủ trang đăng ký hiện ở đây.',
    eyebrow: 'Showcase',
    title: 'Các trang làm bằng Perlink',
    description: 'Trang thật, do chính người làm chọn hiện ở đây. Chủ trang tự bật trong phần Cài đặt của trang và có thể tắt bất cứ lúc nào.',
    emptyTitle: 'Chưa có trang nào',
    emptyText: 'Trang này chỉ hiện các trang mà chủ trang đã đồng ý, và chưa ai bật cả. Trang của bạn có thể là trang đầu tiên.',
    howTitle: 'Cách để trang của bạn hiện ở đây',
    how: ['Làm trang và đăng lên', 'Mở phần Cài đặt của trang', 'Bật “Hiện trên perlink.to/showcase”'],
    start: 'Làm trang của bạn',
    visit: 'Xem trang',
    room: 'Phòng 3D',
    note: 'Trang có mật khẩu, chưa đăng hoặc vẫn còn nội dung mẫu sẽ không được hiện.',
  },
}

const zh: HomeCopy = {
  headline: {
    before: '为',
    after: '打造的个人网站',
    words: ['创作者', '咖啡馆', '情侣', '艺术家'],
    all: '创作者、咖啡馆、情侣和艺术家',
  },
  person: {
    sample: '示例',
    job: '产品设计师',
    links: ['作品集', '最新项目', '预约通话'],
    page: '页面',
    room: '3D 房间',
    switchLabel: '查看页面或它的 3D 房间',
    roomCaption: '同一个页面，变成可以走动的房间',
    pageAlt: '产品设计师 Mia Laurent 的 Perlink 示例页面',
    roomAlt: '同一个页面变成樱花园里的 Perlink 3D 房间',
  },
  sampleOf: (name, job) => `示例：${name}，${job}`,
  jobs: {
    'personal': '产品设计师',
    'restaurant': '家庭餐馆',
    'hotel': '海边民宿',
    'cafe': '咖啡和蛋糕',
    'creator': '插画师',
    'link-in-bio': '内容创作者',
    'services': '摄影师',
    'event': '即将结婚',
  },
  claimBand: {
    templates: { title: '找到合适的了吗？', text: '先占下你的地址，再选模板。' },
    worlds: { title: '想要一个自己的房间？', text: '每个网站都带一个 3D 房间。从你的名字开始。' },
  },
  share: {
    eyebrow: '分享',
    title: '分享到大家常用的聊天应用',
    description: '你的页面可以通过当地人常用的应用发出去，也可以印在纸上。',
    points: [
      { title: 'Zalo、LINE、KakaoTalk', text: '分享面板会把你所用语言里常用的应用排在前面，旁边还有 Facebook、WhatsApp、Telegram 和 X。' },
      { title: '可打印的二维码卡片', text: '下载一张带有你的名字、一句“扫码看菜单”之类的话和二维码的卡片，清晰到可以放在桌上或贴在橱窗。' },
      { title: '一个短链接', text: 'perlink.to/你的名字，放在简介、收据或消息里都合适。' },
    ],
    sheetTitle: '分享你的页面',
    copy: '复制',
    native: '更多应用',
    qrCta: '扫码查看我的页面',
    qrCaption: 'perlink.to/yourname',
    sample: '示例',
  },
  stats: {
    eyebrow: '统计',
    title: '看看谁来访问，点了什么',
    description: '每个页面统计访问量，每个链接统计点击。免费版保留 30 天的数据。',
    example: '示例数字',
    period: '最近 7 天',
    views: '页面浏览',
    visitors: '访客',
    clicks: '链接点击',
    linksTitle: '各链接点击',
    links: ['预订座位', '菜单', 'Instagram', '路线'],
    sourcesTitle: '访客来源',
    sources: ['Instagram', '二维码', 'Zalo', 'Google'],
    note: '为展示布局而编的数字，不是真实结果。',
  },
  features: {
    eyebrow: '功能',
    title: '免费开始，需要时再加',
    description: 'Perlink 大部分功能免费。少数功能需要套餐，每张卡片都写明是哪个。',
    free: '免费',
    plan: plan => `${plan} 套餐`,
    items: {
      domain: { title: '自己的域名', text: '用 yourname.com 代替 perlink.to/yourname 展示你的网站。' },
      password: { title: '密码和开放时间', text: '让页面保持私密，或在设定的时间自动打开，像个惊喜。' },
      shop: { title: '商店和订单', text: '免费上架带“下单”按钮的商品；使用 Starter 可跟踪每个订单从新订单到已发货。' },
      stats: { title: '按页面和链接统计', text: '访问量、来源以及大家点了什么。' },
      qr: { title: '二维码卡片', text: '可打印的卡片，带二维码和一句你自己的话。' },
      forms: { title: '预约和留言', text: '预约和联系表单，直接进入你的收件箱。' },
    },
    pricing: '比较套餐',
  },
  mobile: {
    eyebrow: '在手机上',
    title: '用手机就能编辑一切',
    text: '整个编辑器都能在手机上用：上班路上改个价格，加上今晚的照片，一键发布。',
    points: ['点页面的任何部分即可编辑', '拖动模块调整顺序', '准备好了再发布'],
    mockAlt: '手机上的 Perlink 编辑器',
    tabs: ['内容', '页头', '设计'],
    blocks: ['链接', '菜单', '营业时间', '相册'],
    publish: '发布',
    add: '添加模块',
  },
  showcase: {
    metaTitle: '展示：用 Perlink 做的页面',
    metaDescription: '用 Perlink 做的个人网站、菜单和作品集，由页面主人自己选择展示。',
    eyebrow: '展示',
    title: '用 Perlink 做的页面',
    description: '真实的页面，由制作者自己选择在这里展示。主人在网站设置里开启，随时可以退出。',
    emptyTitle: '这里还没有页面',
    emptyText: '这里只展示主人同意展示的网站，目前还没有人开启。你的可能是第一个。',
    howTitle: '如何出现在这里',
    how: ['制作并发布你的页面', '打开网站的设置', '开启“在 perlink.to/showcase 展示”'],
    start: '制作你的页面',
    visit: '访问',
    room: '3D 房间',
    note: '有密码、尚未发布或仍是模板示例内容的网站不会展示。',
  },
}

const ja: HomeCopy = {
  headline: {
    before: '',
    after: 'のための個人サイト',
    words: ['クリエイター', 'カフェ', 'カップル', 'アーティスト'],
    all: 'クリエイター、カフェ、カップル、アーティスト',
  },
  person: {
    sample: 'サンプル',
    job: 'プロダクトデザイナー',
    links: ['ポートフォリオ', '最新プロジェクト', '通話を予約'],
    page: 'ページ',
    room: '3Dルーム',
    switchLabel: 'ページか3Dルームを表示',
    roomCaption: '同じページが、歩き回れる部屋に',
    pageAlt: 'プロダクトデザイナー Mia Laurent の Perlink サンプルページ',
    roomAlt: '同じページを桜の庭の Perlink 3Dルームにしたもの',
  },
  sampleOf: (name, job) => `サンプル：${name}（${job}）`,
  jobs: {
    'personal': 'プロダクトデザイナー',
    'restaurant': '家族経営のレストラン',
    'hotel': '海辺の民泊',
    'cafe': 'コーヒーとケーキ',
    'creator': 'イラストレーター',
    'link-in-bio': 'コンテンツクリエイター',
    'services': '写真家',
    'event': '結婚式の準備中',
  },
  claimBand: {
    templates: { title: '合うものは見つかりましたか？', text: 'まずアドレスを確保して、テンプレートはそのあとで。' },
    worlds: { title: '自分だけの部屋がほしい？', text: 'どのサイトにも3Dルームが付いています。まずは名前から。' },
  },
  share: {
    eyebrow: 'シェア',
    title: 'みんなが使うチャットアプリでシェア',
    description: 'あなたのページを、地元でよく使われるアプリで、そして紙でも届けられます。',
    points: [
      { title: 'Zalo・LINE・KakaoTalk', text: 'シェア画面では、あなたの言語でよく使われるアプリが先頭に。Facebook、WhatsApp、Telegram、X も並びます。' },
      { title: '印刷できるQRカード', text: '名前と「スキャンしてメニューを見る」のような一言、QRコードが入ったカードをダウンロード。テーブルや窓に貼れる鮮明さです。' },
      { title: '短いリンクひとつ', text: 'perlink.to/yourname はプロフィールにも、レシートにも、メッセージにも収まります。' },
    ],
    sheetTitle: 'ページをシェア',
    copy: 'コピー',
    native: 'ほかのアプリ',
    qrCta: 'スキャンしてページを見る',
    qrCaption: 'perlink.to/yourname',
    sample: 'サンプル',
  },
  stats: {
    eyebrow: 'アクセス解析',
    title: '誰が見て、どこをタップしたか',
    description: 'ページごとの閲覧数と、リンクごとのタップ数がわかります。無料プランでは30日分を保存します。',
    example: '数字は例です',
    period: '過去7日間',
    views: 'ページビュー',
    visitors: '訪問者',
    clicks: 'リンクのタップ',
    linksTitle: 'リンク別のタップ',
    links: ['席を予約', 'メニュー', 'Instagram', '道順'],
    sourcesTitle: '訪問者の流入元',
    sources: ['Instagram', 'QRコード', 'Zalo', 'Google'],
    note: 'レイアウトを見せるための架空の数字で、実際の結果ではありません。',
  },
  features: {
    eyebrow: '機能',
    title: '無料で始めて、必要なときに追加',
    description: 'Perlink のほとんどは無料です。一部はプランに含まれ、どのプランかを各カードに書いています。',
    free: '無料',
    plan: plan => `${plan} プラン`,
    items: {
      domain: { title: '独自ドメイン', text: 'perlink.to/yourname の代わりに yourname.com でサイトを公開。' },
      password: { title: 'パスワードと公開時刻', text: 'ページを非公開にしたり、サプライズのように決めた時刻に公開したり。' },
      shop: { title: 'ショップと注文', text: '「注文」ボタン付きの商品掲載は無料。Starter なら注文を新規から発送済みまで管理できます。' },
      stats: { title: 'ページ・リンク別の解析', text: '閲覧数、流入元、タップされた場所。' },
      qr: { title: 'QRカード', text: 'QRコードと自分の一言が入った、印刷できるカード。' },
      forms: { title: '予約とメッセージ', text: '予約フォームとお問い合わせフォームが受信箱に届きます。' },
    },
    pricing: 'プランを比較',
  },
  mobile: {
    eyebrow: 'スマホで',
    title: 'スマホだけで全部編集できる',
    text: 'エディタはすべてスマホで使えます。通勤中に価格を変えて、今夜の写真を足して、ワンタップで公開。',
    points: ['ページのどこでもタップして編集', 'ブロックをドラッグして並べ替え', '準備ができたら公開'],
    mockAlt: 'スマホで開いた Perlink のエディタ',
    tabs: ['コンテンツ', 'ヘッダー', 'デザイン'],
    blocks: ['リンク', 'メニュー', '営業時間', 'フォトアルバム'],
    publish: '公開',
    add: 'ブロックを追加',
  },
  showcase: {
    metaTitle: 'ショーケース：Perlink で作られたページ',
    metaDescription: 'Perlink で作られた個人サイト、メニュー、ポートフォリオ。掲載はページの持ち主が自分で選んだものだけです。',
    eyebrow: 'ショーケース',
    title: 'Perlink で作られたページ',
    description: '作った本人がここへの掲載を選んだ、実在のページです。サイトの設定でオンにでき、いつでも外せます。',
    emptyTitle: 'まだ掲載はありません',
    emptyText: 'ここには持ち主が同意したサイトだけが載ります。まだ誰もオンにしていません。最初のひとりになりませんか。',
    howTitle: '掲載されるには',
    how: ['ページを作って公開する', 'サイトの設定を開く', '「perlink.to/showcase に載せる」をオンにする'],
    start: 'ページを作る',
    visit: '見る',
    room: '3Dルーム',
    note: 'パスワード付き、未公開、またはテンプレートのサンプルのままのサイトは掲載されません。',
  },
}

const ko: HomeCopy = {
  headline: {
    before: '',
    after: ' 위한 개인 웹사이트',
    // With the particle each word takes (를 after a vowel, 을 after a consonant)
    words: ['크리에이터를', '카페를', '커플을', '아티스트를'],
    all: '크리에이터, 카페, 커플, 아티스트를',
  },
  person: {
    sample: '샘플',
    job: '프로덕트 디자이너',
    links: ['포트폴리오', '최근 프로젝트', '통화 예약'],
    page: '페이지',
    room: '3D 룸',
    switchLabel: '페이지 또는 3D 룸 보기',
    roomCaption: '같은 페이지가 걸어 다닐 수 있는 방으로',
    pageAlt: '프로덕트 디자이너 Mia Laurent의 Perlink 샘플 페이지',
    roomAlt: '같은 페이지를 벚꽃 정원 속 Perlink 3D 룸으로 만든 모습',
  },
  sampleOf: (name, job) => `샘플: ${name}, ${job}`,
  jobs: {
    'personal': '프로덕트 디자이너',
    'restaurant': '가족 식당',
    'hotel': '바닷가 홈스테이',
    'cafe': '커피와 케이크',
    'creator': '일러스트레이터',
    'link-in-bio': '콘텐츠 크리에이터',
    'services': '사진작가',
    'event': '결혼 준비 중',
  },
  claimBand: {
    templates: { title: '마음에 드는 템플릿을 찾았나요?', text: '주소부터 먼저 잡고, 템플릿은 그다음에 고르세요.' },
    worlds: { title: '나만의 방을 갖고 싶나요?', text: '모든 사이트에 3D 룸이 함께 있어요. 이름부터 시작하세요.' },
  },
  share: {
    eyebrow: '공유',
    title: '사람들이 이미 쓰는 메신저로 공유',
    description: '내 페이지를 우리 동네에서 많이 쓰는 앱으로, 그리고 종이로도 보낼 수 있어요.',
    points: [
      { title: 'Zalo, LINE, KakaoTalk', text: '공유 화면은 내 언어에서 많이 쓰는 앱을 먼저 보여 주고, Facebook, WhatsApp, Telegram, X도 함께 있어요.' },
      { title: '인쇄용 QR 카드', text: '이름과 “스캔해서 메뉴 보기” 같은 한 줄, QR 코드가 들어간 카드를 내려받으세요. 테이블이나 창에 붙여도 선명해요.' },
      { title: '짧은 링크 하나', text: 'perlink.to/yourname은 프로필에도, 영수증에도, 메시지에도 쏙 들어가요.' },
    ],
    sheetTitle: '내 페이지 공유',
    copy: '복사',
    native: '다른 앱',
    qrCta: '스캔해서 내 페이지 보기',
    qrCaption: 'perlink.to/yourname',
    sample: '샘플',
  },
  stats: {
    eyebrow: '통계',
    title: '누가 방문하고 무엇을 눌렀는지',
    description: '페이지마다 방문 수를, 링크마다 탭 수를 세요. 무료 플랜은 30일 치를 보관해요.',
    example: '예시 숫자',
    period: '최근 7일',
    views: '페이지 조회',
    visitors: '방문자',
    clicks: '링크 탭',
    linksTitle: '링크별 탭',
    links: ['테이블 예약', '메뉴', 'Instagram', '길찾기'],
    sourcesTitle: '방문 경로',
    sources: ['Instagram', 'QR 코드', 'Zalo', 'Google'],
    note: '화면 구성을 보여 주기 위한 가상의 숫자이며, 실제 결과가 아니에요.',
  },
  features: {
    eyebrow: '기능',
    title: '무료로 시작하고, 필요할 때 더하세요',
    description: 'Perlink의 대부분은 무료예요. 몇 가지는 플랜에 포함되며, 카드마다 어떤 플랜인지 적혀 있어요.',
    free: '무료',
    plan: plan => `${plan} 플랜`,
    items: {
      domain: { title: '나만의 도메인', text: 'perlink.to/yourname 대신 yourname.com으로 사이트를 보여 주세요.' },
      password: { title: '비밀번호와 공개 시간', text: '페이지를 비공개로 두거나, 서프라이즈처럼 정한 시간에 열리게 하세요.' },
      shop: { title: '쇼핑과 주문', text: '주문 버튼이 있는 상품 등록은 무료, Starter로 주문을 신규부터 배송 완료까지 관리해요.' },
      stats: { title: '페이지·링크별 통계', text: '방문 수, 방문 경로, 사람들이 누른 곳.' },
      qr: { title: 'QR 카드', text: 'QR 코드와 나만의 한 줄이 들어간 인쇄용 카드.' },
      forms: { title: '예약과 메시지', text: '예약·문의 양식이 받은편지함으로 바로 와요.' },
    },
    pricing: '플랜 비교',
  },
  mobile: {
    eyebrow: '휴대폰에서',
    title: '휴대폰으로 모든 걸 편집하세요',
    text: '편집기 전체가 휴대폰에서 돌아가요. 출근길에 가격을 바꾸고, 오늘 밤 사진을 더하고, 한 번에 게시하세요.',
    points: ['페이지 어디든 탭해서 편집', '블록을 끌어 순서 바꾸기', '준비되면 게시'],
    mockAlt: '휴대폰에서 연 Perlink 편집기',
    tabs: ['콘텐츠', '헤더', '디자인'],
    blocks: ['링크', '메뉴', '영업시간', '사진 앨범'],
    publish: '게시',
    add: '블록 추가',
  },
  showcase: {
    metaTitle: '쇼케이스: Perlink로 만든 페이지',
    metaDescription: 'Perlink로 만든 개인 웹사이트, 메뉴, 포트폴리오. 페이지 주인이 직접 소개를 선택한 것만 보여요.',
    eyebrow: '쇼케이스',
    title: 'Perlink로 만든 페이지',
    description: '만든 사람이 직접 소개하기로 한 실제 페이지예요. 사이트 설정에서 켤 수 있고, 언제든 뺄 수 있어요.',
    emptyTitle: '아직 소개된 페이지가 없어요',
    emptyText: '이곳에는 주인이 동의한 사이트만 나오는데, 아직 아무도 켜지 않았어요. 첫 번째 주인공이 되어 보세요.',
    howTitle: '소개되는 방법',
    how: ['페이지를 만들어 게시하기', '사이트 설정 열기', '“perlink.to/showcase에 소개하기” 켜기'],
    start: '내 페이지 만들기',
    visit: '보기',
    room: '3D 룸',
    note: '비밀번호가 있거나, 게시 전이거나, 아직 템플릿 샘플 그대로인 사이트는 소개되지 않아요.',
  },
}

export const HOME_COPY: Record<MarketingLang, HomeCopy> = { en, vi, zh, ja, ko }
