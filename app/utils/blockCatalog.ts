// The blocks you can add to a page: icon, colour group and search words.
// Shared by the "Add block" picker and the block rows in the editor, so a
// block looks the same in both.

export interface BlockOption {
  id: string
  key: string
  icon: string
  group: 'content' | 'business' | 'extras'
  /** Extra words people may search for */
  keywords: string
}

export const BLOCK_CATALOG: BlockOption[] = [
  { id: 'links', key: 'links', icon: 'i-lucide-link', group: 'content', keywords: 'link url website button liên kết nút' },
  { id: 'social', key: 'social', icon: 'i-lucide-at-sign', group: 'content', keywords: 'instagram facebook tiktok zalo youtube mạng xã hội' },
  { id: 'text', key: 'text', icon: 'i-lucide-text', group: 'content', keywords: 'about intro paragraph giới thiệu văn bản đoạn' },
  { id: 'image-album', key: 'imageAlbum', icon: 'i-lucide-images', group: 'content', keywords: 'photo gallery picture ảnh hình album' },
  { id: 'blog', key: 'blog', icon: 'i-lucide-newspaper', group: 'content', keywords: 'blog post article news story bài viết tin tức nhật ký' },
  { id: 'video', key: 'video', icon: 'i-lucide-clapperboard', group: 'content', keywords: 'youtube tiktok vimeo video clip' },
  { id: 'menu', key: 'menu', icon: 'i-lucide-utensils', group: 'business', keywords: 'price list services rooms thực đơn bảng giá dịch vụ phòng món' },
  { id: 'hours', key: 'hours', icon: 'i-lucide-clock', group: 'business', keywords: 'opening hours giờ mở cửa lịch' },
  { id: 'contact', key: 'contact', icon: 'i-lucide-map-pin', group: 'business', keywords: 'address phone map email địa chỉ điện thoại bản đồ liên hệ' },
  { id: 'form', key: 'form', icon: 'i-lucide-calendar-check', group: 'business', keywords: 'booking reservation appointment rsvp đặt lịch đặt bàn đặt chỗ form' },
  { id: 'products', key: 'products', icon: 'i-lucide-shopping-bag', group: 'business', keywords: 'shop store product sell order shopee tiktok shop lazada sản phẩm bán hàng đặt hàng cửa hàng' },
  { id: 'book-call', key: 'bookCall', icon: 'i-lucide-calendar-clock', group: 'business', keywords: 'book a call meeting schedule cal.com calendly appointment consultation đặt lịch gọi hẹn gặp tư vấn cuộc gọi' },
  { id: 'press', key: 'press', icon: 'i-lucide-award', group: 'business', keywords: 'as featured in press media logos news podcast seen on clients partners báo chí truyền thông logo đối tác khách hàng xuất hiện trên' },
  { id: 'commission', key: 'commission', icon: 'i-lucide-palette', group: 'business', keywords: 'commission commissions open closed slots queue waitlist artist vtuber status nhận đặt vẽ slot hàng chờ họa sĩ 依頼 受付 커미션' },
  { id: 'testimonials', key: 'testimonials', icon: 'i-lucide-quote', group: 'business', keywords: 'reviews feedback đánh giá cảm nhận khách hàng' },
  { id: 'vietqr', key: 'vietqr', icon: 'i-lucide-qr-code', group: 'extras', keywords: 'bank transfer payment donate qr chuyển khoản thanh toán ủng hộ ngân hàng' },
  { id: 'birthday-countdown', key: 'birthdayCountdown', icon: 'i-lucide-cake', group: 'extras', keywords: 'countdown count up together anniversary birthday wedding event đếm ngược đếm ngày yêu kỷ niệm sinh nhật đám cưới sự kiện' },
  { id: 'letter', key: 'letter', icon: 'i-lucide-mail-open', group: 'extras', keywords: 'letter love note envelope message invitation thư tình thư tay phong bì lời nhắn thiệp mời' },
  { id: 'event', key: 'event', icon: 'i-lucide-calendar-heart', group: 'extras', keywords: 'event date time venue invitation wedding party ceremony add to calendar save the date sự kiện ngày giờ địa điểm thiệp mời đám cưới tiệc lễ' },
  { id: 'question', key: 'question', icon: 'i-lucide-circle-help', group: 'extras', keywords: 'question yes no valentine will you be my proposal apology forgive câu hỏi đồng ý tỏ tình cầu hôn làm lành xin lỗi' },
  { id: 'open-to-work', key: 'openToWork', icon: 'i-lucide-briefcase', group: 'content', keywords: 'open to work hire me job hiring cv resume available freelance portfolio tìm việc tuyển dụng việc làm sẵn sàng nhận việc thuê' },
  { id: 'timeline', key: 'timeline', icon: 'i-lucide-milestone', group: 'content', keywords: 'timeline story milestones schedule history our story dòng thời gian câu chuyện kỷ niệm lịch trình cột mốc' },
]

/** Icon tile colours by group */
export const BLOCK_TINT = {
  content: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  business: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  extras: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
} as const

const BY_ID = new Map(BLOCK_CATALOG.map(b => [b.id, b]))

/** A block's icon and tile colour, by block name */
export function blockLook(id: string) {
  const block = BY_ID.get(id)
  return block ? { icon: block.icon, tint: BLOCK_TINT[block.group] } : null
}
