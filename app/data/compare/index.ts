// Comparison pages: Perlink next to the tools people search for by name
// (Linktree first). Honest on both sides: what the other tool does better,
// and only claims about it that are on its own pricing page, dated. English
// and Vietnamese only, like the other long guides.

export interface CompareSection {
  title: string
  paragraphs: string[]
  bullets?: string[]
}

export interface CompareText {
  /** <title>, under 60 characters, keyword first */
  seoTitle: string
  /** Meta description, 140-160 characters */
  description: string
  /** Short label above the H1, also the breadcrumb name and link text */
  eyebrow: string
  title: string
  /** Answers the search in 2-3 sentences */
  intro: string
  sections: CompareSection[]
  table?: { title: string; note?: string; columns: [string, string, string]; rows: [string, string, string][] }
  faq: { q: string; a: string }[]
  ctaTitle: string
  ctaText: string
}

export interface CompareTopic {
  id: string
  path: { en: string; vi: string }
  templates: string[]
  /** Last real content change, YYYY-MM-DD */
  updated: string
  readMinutes: number
  en: CompareText
  vi: CompareText
}

const LINKTREE_PRICING = 'https://linktr.ee/s/pricing'

export const COMPARE_TOPICS: CompareTopic[] = [
  {
    id: 'linktree-alternatives',
    path: { en: '/linktree-alternatives', vi: '/vi/thay-the-linktree' },
    templates: ['link-in-bio', 'creator', 'restaurant', 'blog'],
    updated: '2026-12-05',
    readMinutes: 6,
    en: {
      seoTitle: 'Linktree Alternatives (2026): When a List of Links Isn’t Enough',
      description: 'Looking for a Linktree alternative? What to compare (free plan, branding, domain, blog, menus, price) and which kind of tool fits a creator, a café or a wedding.',
      eyebrow: 'Linktree alternatives',
      title: 'Linktree alternatives: pick by what your page has to do',
      intro: 'Linktree is a good list of links. People look elsewhere when their page has to do more: show a menu with prices, take bookings, carry a blog, invite guests, or look like their own website. Here is what to compare, and which kind of tool fits which job.',
      sections: [
        {
          title: 'What to compare before you switch',
          paragraphs: ['Most link-in-bio tools look alike on the first screen. The differences show up in the details you only notice after a few weeks:'],
          bullets: [
            'The free plan: how many pages, and whether the tool’s badge stays on your page.',
            'Your own domain: whether you can use yourname.com, and on which plan.',
            'Content beyond links: menus with prices, products, forms, a blog, photo albums, videos.',
            'Who sees it: does the page load fast on a phone on mobile data, and is it a real page search engines can read?',
            'Language: the editor and the visitor-facing labels (opening hours, “Book now”) in your language.',
            'Price over a year, not a month: most tools give two months free on yearly billing.',
          ],
        },
        {
          title: 'Three kinds of alternative',
          paragraphs: [
            'Other link-in-bio tools are the closest swap: the same idea, with a different design, price or focus (selling digital products, for example).',
            'Simple one-page site builders give you more freedom over the layout, but you build the page yourself, from a blank canvas or a theme.',
            'Full website builders do everything, including large online shops, but take more time to set up and cost more each month.',
          ],
        },
        {
          title: 'Where Perlink fits',
          paragraphs: [
            'Perlink sits between a link-in-bio tool and a website builder. You start from a template made for your situation (a creator, a café menu, a homestay, a wedding invitation, a birthday surprise, a blog) and swap in your own words and photos. The page lives at perlink.to/yourname, and the same page can be opened as a small 3D room people walk around.',
            'It is free to start with one live site. Paid plans run from US$6 to US$100 a month, and Plus (US$20 a month) adds your own domain and removes the Perlink badge. For a one-off occasion there are passes paid once: the Wedding pass and the Birthday pass.',
          ],
          bullets: [
            'Blocks for menus with prices, products and order forms, opening hours, maps, forms, photo albums, videos, a blog, timelines, countdowns, RSVP replies and VietQR bank-transfer codes.',
            'Every published blog post is its own page with a title, summary and preview image, in the sitemap and an RSS feed.',
            'The dashboard in English, Vietnamese, Chinese, Japanese and Korean.',
          ],
        },
        {
          title: 'When to stay on Linktree',
          paragraphs: [
            'If your page really is a list of links and you rely on Linktree’s integrations or its mobile app, switching gains you little. Linktree is older, better known and has a larger set of connected apps than Perlink.',
          ],
        },
      ],
      table: {
        title: 'Which kind of tool fits which page',
        columns: ['Your page', 'A good fit', 'Why'],
        rows: [
          ['Links to your socials and latest video', 'Any link-in-bio tool', 'You only need a list; pick the one you like the look of.'],
          ['A café or restaurant menu behind a QR code', 'Perlink', 'A menu block with prices, opening hours and a map, plus a QR code for the table.'],
          ['A personal site with a blog', 'Perlink, or a website builder', 'Perlink gives each post its own page without setting anything up.'],
          ['A wedding invitation or birthday surprise', 'Perlink', 'Templates with a sealed letter, countdown, RSVP and a 3D room, paid once with a pass.'],
          ['A large online shop', 'A full website builder', 'Inventory, shipping and checkout need a dedicated shop platform.'],
        ],
      },
      faq: [
        { q: 'Is there a free Linktree alternative?', a: 'Yes. Perlink’s free plan includes one live site with templates, a blog, forms, analytics and a 3D room. Unlimited drafts on every plan.' },
        { q: 'Can I move from Linktree to Perlink?', a: 'There is no automatic import. Pick a template, add your links and blocks (it takes a few minutes), then replace the link in your Instagram or TikTok bio.' },
        { q: 'Can I remove the “Made with Perlink” badge?', a: 'Yes, on the Plus plan (US$20 a month) or Max.' },
        { q: 'Can I use my own domain?', a: 'Yes, on Plus (3 domains) or Max (20). The site also keeps its perlink.to address.' },
      ],
      ctaTitle: 'Try it with your own name',
      ctaText: 'Claim perlink.to/yourname, pick a template and see your page in a minute. Free, no card.',
    },
    vi: {
      seoTitle: 'Thay thế Linktree (2026): khi một danh sách link là chưa đủ',
      description: 'Tìm công cụ thay thế Linktree? Những gì cần so sánh (gói miễn phí, logo, tên miền, blog, menu, giá) và loại công cụ nào hợp với creator, quán cà phê hay đám cưới.',
      eyebrow: 'Thay thế Linktree',
      title: 'Thay thế Linktree: chọn theo việc trang của bạn cần làm',
      intro: 'Linktree là một danh sách link tốt. Người ta tìm công cụ khác khi trang cần làm nhiều hơn: hiện menu có giá, nhận đặt chỗ, có blog, mời khách, hay trông như một website của riêng mình. Dưới đây là những gì cần so sánh, và loại công cụ nào hợp với việc gì.',
      sections: [
        {
          title: 'Cần so sánh gì trước khi đổi',
          paragraphs: ['Các công cụ link in bio nhìn qua thì giống nhau. Khác biệt nằm ở những chi tiết bạn chỉ thấy sau vài tuần dùng:'],
          bullets: [
            'Gói miễn phí: được mấy trang, và logo của công cụ có nằm trên trang bạn không.',
            'Tên miền riêng: có dùng được tenban.com không, và ở gói nào.',
            'Nội dung ngoài link: menu có giá, sản phẩm, form, blog, album ảnh, video.',
            'Người xem: trang có mở nhanh trên điện thoại dùng 4G không, và có phải trang thật mà Google đọc được không.',
            'Ngôn ngữ: trang quản lý và các chữ khách thấy (giờ mở cửa, "Đặt ngay") có tiếng Việt không.',
            'Giá cả năm, không chỉ một tháng: đa số công cụ tặng hai tháng khi trả theo năm.',
          ],
        },
        {
          title: 'Ba nhóm công cụ thay thế',
          paragraphs: [
            'Các công cụ link in bio khác là lựa chọn gần nhất: cùng ý tưởng, khác thiết kế, giá hoặc trọng tâm (ví dụ bán sản phẩm số).',
            'Công cụ làm website một trang cho bạn tự do bố cục hơn, nhưng bạn phải tự dựng trang từ trang trắng hoặc một theme.',
            'Công cụ làm website đầy đủ làm được mọi thứ, kể cả cửa hàng lớn, nhưng mất nhiều thời gian dựng hơn và tốn tiền hơn mỗi tháng.',
          ],
        },
        {
          title: 'Perlink nằm ở đâu',
          paragraphs: [
            'Perlink nằm giữa công cụ link in bio và công cụ làm website. Bạn bắt đầu từ một mẫu làm sẵn cho đúng trường hợp của mình (creator, menu quán cà phê, homestay, thiệp cưới, web sinh nhật bất ngờ, blog) rồi thay chữ và ảnh của bạn. Trang nằm ở perlink.to/tên-bạn, và cùng trang đó mở được thành một phòng 3D nhỏ để mọi người dạo quanh.',
            'Bắt đầu miễn phí với một trang. Gói trả phí từ 150.000đ tới 2.500.000đ một tháng, gói Plus (500.000đ một tháng) có tên miền riêng và bỏ logo Perlink. Với một dịp duy nhất thì có các gói trả một lần: Gói Đám cưới và Gói Sinh nhật.',
          ],
          bullets: [
            'Các khối menu có giá, sản phẩm và form đặt hàng, giờ mở cửa, bản đồ, form liên hệ, album ảnh, video, blog, dòng thời gian, đếm ngược, xác nhận tham dự và mã VietQR chuyển khoản.',
            'Mỗi bài blog đã đăng là một trang riêng có tiêu đề, tóm tắt và ảnh xem trước, có trong sitemap và RSS.',
            'Trang quản lý bằng tiếng Việt, tiếng Anh, tiếng Trung, tiếng Nhật và tiếng Hàn.',
          ],
        },
        {
          title: 'Khi nào nên ở lại Linktree',
          paragraphs: [
            'Nếu trang của bạn đúng là một danh sách link và bạn đang dùng các tích hợp hay ứng dụng điện thoại của Linktree, đổi sang công cụ khác không được thêm bao nhiêu. Linktree ra đời lâu hơn, nổi tiếng hơn và có nhiều ứng dụng kết nối hơn Perlink.',
          ],
        },
      ],
      table: {
        title: 'Loại công cụ nào hợp với trang nào',
        columns: ['Trang của bạn', 'Nên dùng', 'Vì sao'],
        rows: [
          ['Link tới mạng xã hội và video mới nhất', 'Công cụ link in bio nào cũng được', 'Bạn chỉ cần một danh sách; chọn cái bạn thấy đẹp.'],
          ['Menu quán cà phê, nhà hàng quét QR', 'Perlink', 'Khối menu có giá, giờ mở cửa, bản đồ và mã QR để đặt trên bàn.'],
          ['Website cá nhân có blog', 'Perlink hoặc công cụ làm website', 'Perlink cho mỗi bài một trang riêng mà không phải cài đặt gì.'],
          ['Thiệp cưới hoặc web sinh nhật bất ngờ', 'Perlink', 'Mẫu có lá thư niêm phong, đếm ngược, xác nhận tham dự và phòng 3D, trả một lần bằng gói pass.'],
          ['Cửa hàng online lớn', 'Công cụ làm website đầy đủ', 'Quản lý kho, vận chuyển và thanh toán cần nền tảng bán hàng chuyên dụng.'],
        ],
      },
      faq: [
        { q: 'Có công cụ thay thế Linktree miễn phí không?', a: 'Có. Gói miễn phí của Perlink gồm một trang với mẫu, blog, form, thống kê và phòng 3D. Bản nháp không giới hạn ở mọi gói.' },
        { q: 'Chuyển từ Linktree sang Perlink được không?', a: 'Chưa có công cụ nhập tự động. Bạn chọn một mẫu, thêm link và các khối (mất vài phút), rồi thay link trong bio Instagram hay TikTok.' },
        { q: 'Bỏ được dòng "Made with Perlink" không?', a: 'Được, ở gói Plus (500.000đ một tháng) hoặc Max.' },
        { q: 'Dùng tên miền riêng được không?', a: 'Được, ở gói Plus (3 tên miền) hoặc Max (20). Trang vẫn giữ địa chỉ perlink.to.' },
      ],
      ctaTitle: 'Thử ngay với tên của bạn',
      ctaText: 'Chọn perlink.to/tên-bạn, chọn một mẫu và xem trang của bạn sau một phút. Miễn phí, không cần thẻ.',
    },
  },
  {
    id: 'perlink-vs-linktree',
    path: { en: '/perlink-vs-linktree', vi: '/vi/perlink-va-linktree' },
    templates: ['link-in-bio', 'creator', 'personal', 'cafe'],
    updated: '2026-12-05',
    readMinutes: 5,
    en: {
      seoTitle: 'Perlink vs Linktree (2026): Features and Prices Compared',
      description: 'Perlink vs Linktree side by side: free plans, prices, removing the badge, menus, blog and 3D rooms, plus where Linktree is the better choice. Updated December 2026.',
      eyebrow: 'Perlink vs Linktree',
      title: 'Perlink vs Linktree: a list of links, or a small website?',
      intro: 'Linktree is built around a list of links with apps for embeds and selling. Perlink builds a small mobile website from a template (with menus, a blog, forms and invitations) that can also be opened as a 3D room. Pick Linktree for a pure link list with many integrations, Perlink when the page has to show more than links.',
      sections: [
        {
          title: 'The short answer',
          paragraphs: ['Both start free and both put your page at a short address you can paste into a social bio. The difference is what the page is.'],
          bullets: [
            'Linktree: a list of links and buttons, with a large set of connected apps and a mobile app.',
            'Perlink: a mobile website from a template, with blocks for menus, products, forms, a blog, invitations and payments by VietQR, plus a 3D room.',
          ],
        },
        {
          title: 'Where Perlink does more',
          paragraphs: ['Perlink suits pages that would otherwise need a small website:'],
          bullets: [
            'Restaurants and cafés: a menu with prices, opening hours and a QR code for the tables.',
            'Personal sites and blogs: each post on its own page, ready for search engines, with an RSS feed.',
            'Occasions: wedding invitations with RSVP and guest links, birthday surprises with a sealed letter and countdown, sold as one-time passes.',
            'A 3D room: the same page as a room on a floating land, with a guestbook and a room video for TikTok and Reels.',
            'Vietnamese businesses: VietQR bank-transfer codes and a dashboard in Vietnamese.',
          ],
        },
        {
          title: 'Where Linktree does more',
          paragraphs: [
            'Linktree has been around far longer, is the name most people recognise, and connects to many more apps and services. It also has a mobile app for editing; Perlink is edited in the browser, which works on phones. If those matter to you, Linktree is the safer choice.',
          ],
        },
        {
          title: 'Prices',
          paragraphs: [
            'Perlink: Free (one live site), Starter US$6, Plus US$20 (own domain, no Perlink badge), Max US$100 a month; a year costs ten months. Passes paid once: Wedding US$8, Birthday US$6.',
            `Linktree lists a free plan and paid plans from about US$9 to US$35 a month in December 2026, with removing its branding from the Pro plan up. Prices change, so check ${LINKTREE_PRICING} before deciding.`,
          ],
        },
      ],
      table: {
        title: 'Side by side',
        note: `Linktree is a trademark of its owner. Linktree details from its pricing page, December 2026 (${LINKTREE_PRICING}); check it for current features.`,
        columns: ['', 'Perlink', 'Linktree'],
        rows: [
          ['What the page is', 'A mobile website from a template, also a 3D room', 'A list of links and buttons'],
          ['Free plan', 'Yes, one live site, unlimited drafts', 'Yes'],
          ['Paid plans', 'US$6–100 a month', 'About US$9–35 a month'],
          ['Remove the tool’s badge', 'Plus (US$20 a month) and Max', 'Pro plan and up'],
          ['Menus, products, forms, blog', 'Built-in blocks', 'Through links and connected apps'],
          ['3D room', 'Yes, on every plan', 'No'],
          ['Connected apps and integrations', 'Few', 'Many'],
          ['Mobile app', 'No, edit in the browser', 'Yes'],
          ['One-time passes for occasions', 'Wedding and Birthday passes', 'No'],
        ],
      },
      faq: [
        { q: 'Is Perlink cheaper than Linktree?', a: 'Perlink’s Starter plan (US$6 a month) is below Linktree’s lowest paid plan at the time of writing. Removing the badge costs US$20 a month on Perlink’s Plus.' },
        { q: 'Can I use both?', a: 'Yes. Some people keep Linktree in their bio and link to a Perlink page for a menu, a blog or an invitation.' },
        { q: 'Does Perlink work for Instagram and TikTok bios?', a: 'Yes. Your page is at perlink.to/yourname; paste it into your bio like any link.' },
        { q: 'Is Perlink only in Vietnamese?', a: 'No. The dashboard is in English, Vietnamese, Chinese, Japanese and Korean, and you can write your page in any language.' },
      ],
      ctaTitle: 'See your page before you decide',
      ctaText: 'Claim perlink.to/yourname and pick a template. It is free, and your Linktree stays where it is while you try.',
    },
    vi: {
      seoTitle: 'Perlink và Linktree (2026): so sánh tính năng và giá',
      description: 'So sánh Perlink và Linktree: gói miễn phí, giá, bỏ logo, menu, blog và phòng 3D, cùng những điểm Linktree tốt hơn. Cập nhật tháng 12/2026.',
      eyebrow: 'Perlink và Linktree',
      title: 'Perlink và Linktree: một danh sách link, hay một website nhỏ?',
      intro: 'Linktree xoay quanh một danh sách link, có thêm ứng dụng để nhúng nội dung và bán hàng. Perlink dựng một website nhỏ cho điện thoại từ mẫu làm sẵn (có menu, blog, form, thiệp mời) và mở được thành phòng 3D. Chọn Linktree nếu chỉ cần danh sách link với nhiều tích hợp, chọn Perlink khi trang cần hiện nhiều hơn link.',
      sections: [
        {
          title: 'Trả lời ngắn',
          paragraphs: ['Cả hai đều bắt đầu miễn phí và đều cho bạn một địa chỉ ngắn để dán vào bio. Khác nhau ở bản chất của trang.'],
          bullets: [
            'Linktree: danh sách link và nút bấm, nhiều ứng dụng kết nối và có app điện thoại.',
            'Perlink: website cho điện thoại dựng từ mẫu, có khối menu, sản phẩm, form, blog, thiệp mời và chuyển khoản VietQR, kèm phòng 3D.',
          ],
        },
        {
          title: 'Perlink làm được nhiều hơn ở đâu',
          paragraphs: ['Perlink hợp với những trang mà nếu không có nó thì bạn phải làm một website nhỏ:'],
          bullets: [
            'Nhà hàng, quán cà phê: menu có giá, giờ mở cửa và mã QR đặt trên bàn.',
            'Website cá nhân và blog: mỗi bài một trang riêng, sẵn sàng cho Google, có RSS.',
            'Các dịp đặc biệt: thiệp cưới có xác nhận tham dự và link riêng cho từng khách, web sinh nhật có lá thư niêm phong và đếm ngược, bán theo gói trả một lần.',
            'Phòng 3D: cùng trang đó thành một căn phòng trên đảo nổi, có sổ lưu bút và video phòng để đăng TikTok, Reels.',
            'Doanh nghiệp Việt Nam: mã VietQR chuyển khoản và trang quản lý tiếng Việt.',
          ],
        },
        {
          title: 'Linktree làm được nhiều hơn ở đâu',
          paragraphs: [
            'Linktree ra đời lâu hơn nhiều, được nhiều người biết đến nhất và kết nối với nhiều ứng dụng, dịch vụ hơn. Linktree còn có app điện thoại để chỉnh sửa; Perlink chỉnh trên trình duyệt, dùng được trên điện thoại. Nếu những điều này quan trọng với bạn, Linktree là lựa chọn an toàn hơn.',
          ],
        },
        {
          title: 'Giá',
          paragraphs: [
            'Perlink: Miễn phí (một trang), Starter 150.000đ, Plus 500.000đ (tên miền riêng, bỏ logo Perlink), Max 2.500.000đ một tháng; trả theo năm chỉ tính mười tháng. Gói trả một lần: Đám cưới 199.000đ, Sinh nhật 129.000đ.',
            `Linktree có gói miễn phí và các gói trả phí khoảng 9 tới 35 USD một tháng vào tháng 12/2026, bỏ logo Linktree từ gói Pro trở lên. Giá có thể đổi, hãy xem ${LINKTREE_PRICING} trước khi quyết định.`,
          ],
        },
      ],
      table: {
        title: 'Đặt cạnh nhau',
        note: `Linktree là nhãn hiệu của chủ sở hữu. Thông tin Linktree theo trang giá của họ, tháng 12/2026 (${LINKTREE_PRICING}); hãy xem ở đó để biết tính năng hiện tại.`,
        columns: ['', 'Perlink', 'Linktree'],
        rows: [
          ['Trang là gì', 'Website cho điện thoại từ mẫu, kèm phòng 3D', 'Danh sách link và nút bấm'],
          ['Gói miễn phí', 'Có, một trang, bản nháp không giới hạn', 'Có'],
          ['Gói trả phí', '150.000đ–2.500.000đ một tháng', 'Khoảng 9–35 USD một tháng'],
          ['Bỏ logo của công cụ', 'Gói Plus (500.000đ một tháng) và Max', 'Từ gói Pro trở lên'],
          ['Menu, sản phẩm, form, blog', 'Có sẵn các khối', 'Qua link và ứng dụng kết nối'],
          ['Phòng 3D', 'Có, ở mọi gói', 'Không'],
          ['Ứng dụng kết nối, tích hợp', 'Ít', 'Nhiều'],
          ['App điện thoại', 'Không, chỉnh trên trình duyệt', 'Có'],
          ['Gói trả một lần cho dịp đặc biệt', 'Gói Đám cưới, Gói Sinh nhật', 'Không'],
        ],
      },
      faq: [
        { q: 'Perlink có rẻ hơn Linktree không?', a: 'Gói Starter của Perlink (150.000đ một tháng) thấp hơn gói trả phí rẻ nhất của Linktree tại thời điểm viết. Bỏ logo trên Perlink cần gói Plus 500.000đ một tháng.' },
        { q: 'Dùng cả hai được không?', a: 'Được. Nhiều người vẫn để Linktree trong bio và thêm một link tới trang Perlink cho menu, blog hay thiệp mời.' },
        { q: 'Perlink có dùng cho bio Instagram, TikTok được không?', a: 'Được. Trang của bạn ở perlink.to/tên-bạn; dán vào bio như mọi link khác.' },
        { q: 'Perlink chỉ có tiếng Việt thôi à?', a: 'Không. Trang quản lý có tiếng Việt, tiếng Anh, tiếng Trung, tiếng Nhật và tiếng Hàn, và bạn viết trang bằng ngôn ngữ nào cũng được.' },
      ],
      ctaTitle: 'Xem trang của bạn trước khi quyết định',
      ctaText: 'Chọn perlink.to/tên-bạn và một mẫu. Miễn phí, và Linktree của bạn vẫn để nguyên trong lúc bạn thử.',
    },
  },
]

export const COMPARE_PAIRS: [string, string][] = COMPARE_TOPICS.map(t => [t.path.en, t.path.vi])

export function findCompareTopic(path: string) {
  return COMPARE_TOPICS.find(t => t.path.en === path || t.path.vi === path)
}
