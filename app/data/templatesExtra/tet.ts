import { nanoid } from 'nanoid'
import type { PageTemplate } from '../pageTemplates'
import { THEME_PRESETS } from '../themePresets'
import { album, look, noteCopy, noteCopyIn, photo, withIndex } from '../templateKit'
import { type Blocks, RSVP_FIELDS, giftRoom, loungeRoom } from '../pageTemplatesMore'

// Tết and Lunar New Year: a family greeting with lucky money by VietQR, a
// company year-end party before the holiday, and a greeting for Chinese and
// Korean families (no VietQR). Tết Đinh Mùi is Saturday 6 February 2027; in
// Korea, Seollal falls a day later (7 February), as the new moon comes after
// midnight there. Sample text in English with its Vietnamese next to it:
// `s(en, vi)`; the Lunar New Year greeting also has Chinese and Korean:
// `l(en, vi, zh, ko)`.

export const TET_VI: Record<string, string> = {}
function s(en: string, vi: string) {
  TET_VI[en] = vi
  noteCopy(en, vi)
  return en
}

function l(en: string, vi: string, zh: string, ko: string) {
  noteCopyIn('zh', en, zh)
  noteCopyIn('ko', en, ko)
  return s(en, vi)
}

const step = (date: string, title: string, text?: string, image?: string) =>
  ({ id: nanoid(6), date, title, text, imageUrl: image ? photo(image) : undefined })

/** The "Lunar New Year" look (free), with a banner */
function tetTheme(banner: string) {
  const tet = THEME_PRESETS.find(preset => preset.id === 'tet')!.theme
  return {
    ...tet,
    presetId: 'tet',
    header: { ...tet.header, layout: 'banner-circle' as const, bannerUrl: photo(banner), spacing: 'spacious' as const },
    link: { layout: 'centered' as const },
    page: { blockGap: 'relaxed' as const, titleAlign: 'center' as const },
  }
}

const TET_DAY = '2027-02-06'

export const TET_TEMPLATES: PageTemplate[] = [
  // ─── A family's Tết greeting ───────────────────────────────────────
  {
    id: 'tet-family',
    name: 'Tết greeting from the family',
    category: 'gifts',
    description: 'A Tết card for relatives near and far: a letter that greets each guest by name, your year in photos and lucky money (lì xì) by VietQR.',
    icon: 'i-lucide-flower',
    preview: { bg: '#B91C1C', accent: '#FBBF24' },
    build: () => ({
      title: s('Happy Tết from the Nguyễn family', 'Gia đình Nguyễn chúc Tết'),
      bio: s('Year of the Goat 2027 · Wishing you a peaceful, happy new year.', 'Xuân Đinh Mùi 2027 · Chúc cả nhà năm mới an khang, hạnh phúc.'),
      avatarUrl: photo('tet-avatar'),
      themeConfig: {
        ...tetTheme('tet-cover'),
        music: { trackId: 'love-acoustic' },
        roomButton: true,
      },
      blocks: withIndex([
        { name: 'letter', data: { to: s('you and your family', 'bạn và gia đình'), cover: s('A Tết letter for you 🧧', 'Thư chúc Tết gửi bạn 🧧'), body: s('Another year has gone by, and we are grateful for every visit, every call and every message from you.\nThis Tết we wish you good health, a peaceful home and a year full of small joys. May everything you start this year go well.\nIf you can, come by for a cup of tea and a slice of bánh chưng. Our door is always open.', 'Một năm nữa lại qua, nhà mình biết ơn từng lần bạn ghé chơi, từng cuộc gọi và từng lời hỏi thăm.\nTết này, nhà mình chúc bạn và gia đình dồi dào sức khỏe, nhà cửa bình an và một năm thật nhiều niềm vui nhỏ. Chúc mọi việc bắt đầu trong năm mới đều suôn sẻ.\nRảnh thì ghé nhà mình uống chén trà, ăn miếng bánh chưng nhé. Cửa nhà mình lúc nào cũng mở.'), from: s('Minh, Lan and little Bin', 'Minh, Lan và bé Bin'), sealed: true, paper: 'cream', personal: true } },
        { name: 'birthday-countdown', data: { birthDate: TET_DAY, theme: 'card', showAge: false, label: s('Until Tết', 'Còn bao lâu đến Tết'), mode: 'until', repeat: false } },
        { name: 'timeline', data: { title: s('Our year', 'Một năm của nhà mình'), items: [
          step(s('Spring', 'Mùa xuân'), s('Wrapping bánh chưng with grandparents', 'Gói bánh chưng cùng ông bà'), s('Bin folded his first one. It was square-ish.', 'Bin gói chiếc bánh đầu tiên. Cũng gần vuông.'), 'tet-1'),
          step(s('Summer', 'Mùa hè'), s('A trip back to the hometown', 'Về quê thăm họ hàng'), s('Rice fields, cousins and too much food.', 'Đồng lúa, anh chị em họ và ăn no căng bụng.')),
          step(s('Autumn', 'Mùa thu'), s('Bin started school', 'Bin vào lớp Một'), s('New backpack, new friends, no tears (almost).', 'Cặp mới, bạn mới, không khóc (gần như thế).')),
          step(s('Now', 'Bây giờ'), s('Getting ready for Tết', 'Chuẩn bị đón Tết'), s('Flower market, red envelopes, a clean house.', 'Đi chợ hoa, chuẩn bị bao lì xì, dọn dẹp nhà cửa.'), 'tet-2'),
        ] } },
        { name: 'image-album', data: { title: s('Our year in photos', 'Nhìn lại một năm qua ảnh'), images: album('tet-4', 'tet-5', 'tet-3', 'tet-6'), layout: 'grid' } },
        { name: 'text', data: { title: s('Lucky money, online 🧧', 'Lì xì online 🧧'), content: s('Can’t make it home this Tết? Scan the code with your banking app to send lucky money to the little ones. It goes straight to our bank account.', 'Tết này không về được? Mở app ngân hàng, quét mã bên dưới để lì xì cho các bé. Tiền chuyển thẳng vào tài khoản của nhà mình.'), align: 'center', style: 'card' } },
        { name: 'vietqr', data: { theme: 'newyear-2026', note: s('Li xi for Bin', 'Li xi cho Bin') } },
        { name: 'form', data: { title: s('Send us a Tết wish', 'Gửi lời chúc Tết'), description: s('Your wish comes straight to our inbox.', 'Lời chúc của bạn gửi thẳng tới nhà mình.'), kind: 'contact', fields: { phone: false, email: false, date: false, time: false, guests: false, message: true }, submitLabel: s('Send my wish 🌸', 'Gửi lời chúc 🌸') } },
      ] as Blocks),
      room: { ...giftRoom('#7f1d1d', '#8a5a44', '#fbbf24', s('Happy Tết', 'Chúc mừng năm mới'), ['tet-avatar', 'tet-1', 'tet-4'], 'night', 'love-acoustic'), land: 'crimson' },
    }),
  },

  // ─── Company year-end party, before Tết ─────────────────────────────
  {
    id: 'tet-year-end',
    name: 'Year-end party before Tết',
    category: 'events',
    description: 'Your company’s year-end party (tất niên) in red and gold: a letter to the team, the countdown, the evening’s programme, dress code and RSVP.',
    icon: 'i-lucide-party-popper',
    preview: { bg: '#7F1D1D', accent: '#FBBF24' },
    build: () => ({
      title: s('Year-end Party 2026', 'Tiệc Tất Niên 2026'),
      bio: s('Thank you for a wonderful year of the Horse. Let’s see it off together before Tết.', 'Cảm ơn một năm Bính Ngọ đầy nỗ lực. Cùng nhau tiễn năm cũ trước khi về quê ăn Tết nhé!'),
      avatarUrl: photo('tet-6'),
      themeConfig: {
        ...look({
          bg: '#7F1D1D', text: '#FFF7E0', accent: '#FBBF24', onAccent: '#7F1D1D', surface: '#991B1B', border: '#FBBF24', radius: 12, shadow: 'md',
          nameFont: 'Playfair Display, serif', nameWeight: '700', nameSize: '2.2rem', headingFont: 'Playfair Display, serif', bodyFont: 'Be Vietnam Pro, sans-serif',
          header: 'image-overlay', banner: photo('tet-6'), link: 'centered', social: 'outline', gap: 'normal',
        }),
        background: { type: 'gradient', gradient: { angle: 160, from: '#B91C1C', to: '#7F1D1D' } },
        music: { trackId: 'party-celebration' },
      },
      blocks: withIndex([
        { name: 'letter', data: { to: s('our team', 'cả nhà'), body: s('This year we grew, we learned and we pulled through the busy months together. Thank you for every early morning and every late night.\nBefore we all head home for Tết, join us for one evening of good food, awards and a lucky money draw.', 'Năm nay chúng ta lớn hơn, học được nhiều hơn và cùng nhau vượt qua những tháng bận rộn nhất. Cảm ơn mọi người vì từng buổi sáng sớm và từng đêm muộn.\nTrước khi ai cũng về quê ăn Tết, mời cả nhà một buổi tối thật vui: tiệc ngon, vinh danh và bốc thăm lì xì may mắn.'), from: s('The board of directors', 'Ban Giám đốc'), sealed: true, paper: 'cream', personal: true } },
        { name: 'birthday-countdown', data: { birthDate: '2027-01-29', theme: 'card', showAge: false, label: s('The party starts in', 'Còn bao lâu đến tiệc'), mode: 'until', repeat: false } },
        { name: 'event', data: { name: s('Year-end Party', 'Tiệc Tất Niên'), date: '2027-01-29', startTime: '18:00', endTime: '22:00', venue: s('Riverside Palace, Grand Ballroom', 'Riverside Palace, sảnh Grand'), address: s('360D Ben Van Don, District 4, HCMC', '360D Bến Vân Đồn, Quận 4, TP.HCM'), dressCode: s('Áo dài, or anything red and gold', 'Áo dài, hoặc tông đỏ và vàng') } },
        { name: 'timeline', data: { title: s('Tonight', 'Chương trình'), items: [
          step('18:00', s('Check-in & Tết photo corner', 'Check-in & chụp ảnh góc Tết')),
          step('18:45', s('A look back at the year', 'Nhìn lại một năm')),
          step('19:15', s('Dinner & team awards', 'Tiệc tối & vinh danh tập thể')),
          step('20:30', s('Lucky money draw', 'Bốc thăm lì xì may mắn'), s('Red envelopes for everyone, and a few big ones.', 'Ai cũng có lì xì, và vài bao thật to.')),
          step('21:00', s('Music & karaoke', 'Văn nghệ & karaoke')),
        ] } },
        { name: 'form', data: { title: s('Please reply by 20 January', 'Vui lòng xác nhận trước 20/01'), kind: 'rsvp', fields: { ...RSVP_FIELDS, guests: false }, submitLabel: s('Send reply', 'Gửi xác nhận') } },
        { name: 'image-album', data: { title: s('Last year’s party', 'Tất niên năm ngoái'), images: album('gala-1', 'gala-3', 'bar-2', 'bar-1'), layout: 'grid' } },
      ] as Blocks),
      room: loungeRoom('#7f1d1d', '#3a2f24', '#fbbf24', s('Happy New Year', 'Chúc mừng năm mới')),
    }),
  },

  // ─── Lunar New Year, for Chinese and Korean families ──────────────────
  {
    id: 'lunar-new-year',
    name: 'Lunar New Year greeting',
    category: 'gifts',
    description: 'A New Year card in lucky red and gold: a letter that greets each guest by name, the countdown, your year in photos and a box for wishes.',
    icon: 'i-lucide-sparkles',
    preview: { bg: '#B3121F', accent: '#F5C542' },
    build: () => ({
      title: l('Happy Lunar New Year!', 'Chúc mừng năm mới!', '新年快乐！', '새해 복 많이 받으세요!'),
      bio: l('With love from the Chen family · Year of the Goat 2027', 'Thân gửi từ gia đình Trần · Xuân Đinh Mùi 2027', '陈家全家敬上 · 2027 丁未羊年', '김씨네 가족이 드립니다 · 2027 정미년'),
      avatarUrl: photo('tet-avatar'),
      themeConfig: {
        // The red envelope colours, as a look of its own (the Lì xì preset is a Pro theme)
        ...look({
          bg: '#B3121F', text: '#FFF3D6', accent: '#F5C542', onAccent: '#7A0A12', surface: '#8F0D18', border: '#F5C542', radius: 14, shadow: 'lg',
          nameFont: 'Playfair Display, serif', nameWeight: '700', nameSize: '2.25rem', bodyFont: 'Be Vietnam Pro, sans-serif',
          header: 'banner-circle', banner: photo('lny-cover'), link: 'centered', social: 'outline', gap: 'relaxed',
        }),
        music: { trackId: 'love-acoustic' },
        roomButton: true,
      },
      blocks: withIndex([
        { name: 'letter', data: {
          to: l('you and your family', 'bạn và gia đình', '您和家人', '당신과 가족'),
          body: l(
            'As the new year begins, we want to thank you for being part of ours.\nWe wish you good health, peace at home, and luck in everything you set out to do. May the year ahead bring you together with the people you love.\nCome and visit when you can. There will always be tea, and far too many dumplings.',
            'Năm mới đến, nhà mình muốn cảm ơn bạn vì đã là một phần của năm qua.\nChúc bạn dồi dào sức khỏe, gia đình bình an và gặp may trong mọi việc. Mong năm tới bạn luôn được ở bên những người mình thương.\nRảnh thì ghé nhà mình chơi nhé. Lúc nào cũng có trà, và có quá nhiều bánh.',
            '新的一年开始了，感谢您陪我们走过过去的一年。\n祝您身体健康、阖家平安、万事如意。愿新的一年，您和所爱的人常常相聚。\n有空来家里坐坐，茶一直都有，饺子永远包太多。',
            '새해를 맞아, 지난 한 해 함께해 주셔서 고맙다는 말을 전하고 싶어요.\n건강하시고, 가정에 평안이 가득하고, 하시는 일마다 잘되길 바랍니다. 새해에는 사랑하는 사람들과 더 자주 함께하시길.\n시간 될 때 놀러 오세요. 차는 늘 있고, 만두는 언제나 너무 많아요.',
          ),
          from: l('Wei, Mei and little Lucas', 'Vỹ, Mai và bé Lucas', '伟、梅和小乐乐', '민준, 서연 그리고 꼬마 하준'),
          sealed: true, paper: 'cream', personal: true,
        } },
        // Seollal is a day later in Korea in 2027
        { name: 'birthday-countdown', data: { birthDate: l(TET_DAY, TET_DAY, TET_DAY, '2027-02-07'), theme: 'card', showAge: false, label: l('Until the New Year', 'Còn bao lâu đến Tết', '距离新年还有', '설날까지'), mode: 'until', repeat: false } },
        { name: 'image-album', data: { title: l('Our year in photos', 'Nhìn lại một năm qua ảnh', '这一年的我们', '사진으로 보는 우리의 한 해'), images: album('tet-5', 'tet-4', 'tet-1', 'lny-1'), layout: 'grid' } },
        { name: 'form', data: {
          title: l('Send us a New Year wish', 'Gửi lời chúc năm mới', '给我们送上新年祝福', '새해 인사 남기기'),
          description: l('Your wish comes straight to our inbox.', 'Lời chúc của bạn gửi thẳng tới nhà mình.', '您的祝福会直接送到我们这里。', '남겨 주신 인사는 저희에게 바로 전해져요.'),
          kind: 'contact', fields: { phone: false, email: false, date: false, time: false, guests: false, message: true },
          submitLabel: l('Send my wish 🧧', 'Gửi lời chúc 🧧', '送上祝福 🧧', '인사 보내기 🧧'),
        } },
      ] as Blocks),
      room: { ...giftRoom('#8f0d18', '#8a5a44', '#f5c542', l('Happy New Year', 'Chúc mừng năm mới', '新年快乐', '새해 복 많이'), ['tet-avatar', 'tet-5', 'lny-1'], 'night', 'love-acoustic'), land: 'crimson' },
    }),
  },
]
