import { getDB } from '../../utils/db'
import { escapeHtml } from '../../utils/email'
import { getLayout, renderLayout } from '../../utils/emailTemplates'
import { verifyUnsubscribe } from '../../utils/unsubscribe'
import { toAppLanguage, type AppLanguage } from '#shared/language'

// The unsubscribe link in tips and offers (utils/nudges). Opening it shows a
// button, and only pressing it (a POST) turns them off: mail scanners open
// links in emails on their own, and that shouldn't unsubscribe anyone.

const WORDS: Record<AppLanguage, { title: string; ask: string; button: string; done: string; doneText: string; bad: string; failed: string }> = {
  en: {
    title: 'Unsubscribe',
    ask: 'Stop tips and offers from Perlink? You’ll still get emails about your account, payments and your sites’ forms.',
    button: 'Unsubscribe',
    done: 'You’re unsubscribed',
    doneText: 'No more tips or offers from us. Changed your mind, or want to tell us why? Write to support@perlink.to.',
    bad: 'This link doesn’t work. Please write to support@perlink.to and we’ll take you off the list.',
    failed: 'Something went wrong. Please try again, or write to support@perlink.to.',
  },
  vi: {
    title: 'Huỷ đăng ký',
    ask: 'Ngừng nhận gợi ý và ưu đãi từ Perlink? Bạn vẫn nhận email về tài khoản, thanh toán và form trên trang của bạn.',
    button: 'Huỷ đăng ký',
    done: 'Bạn đã huỷ đăng ký',
    doneText: 'Chúng tôi sẽ không gửi gợi ý hay ưu đãi nữa. Đổi ý, hoặc muốn kể lý do? Viết cho support@perlink.to.',
    bad: 'Liên kết này không dùng được. Bạn viết cho support@perlink.to, chúng tôi sẽ gỡ bạn khỏi danh sách.',
    failed: 'Có lỗi xảy ra. Bạn thử lại, hoặc viết cho support@perlink.to.',
  },
  zh: {
    title: '退订',
    ask: '不再接收 Perlink 的建议和优惠？关于账户、付款和网站表单的邮件仍会照常发送。',
    button: '退订',
    done: '已退订',
    doneText: '我们不会再发送建议或优惠。改变主意了，或想告诉我们原因？请写信到 support@perlink.to。',
    bad: '这个链接无效。请写信到 support@perlink.to，我们会帮你退订。',
    failed: '出了点问题。请再试一次，或写信到 support@perlink.to。',
  },
  ja: {
    title: '配信停止',
    ask: 'Perlink からのヒントやご案内の配信を停止しますか？アカウント、お支払い、サイトのフォームに関するメールは引き続き届きます。',
    button: '配信を停止する',
    done: '配信を停止しました',
    doneText: 'ヒントやご案内はもうお送りしません。気が変わった場合や理由を教えていただける場合は、support@perlink.to までご連絡ください。',
    bad: 'このリンクは無効です。support@perlink.to までご連絡いただければ、配信を停止します。',
    failed: 'エラーが発生しました。もう一度お試しいただくか、support@perlink.to までご連絡ください。',
  },
  ko: {
    title: '수신 거부',
    ask: 'Perlink의 팁과 혜택 메일을 그만 받으시겠어요? 계정, 결제, 사이트 양식 관련 메일은 계속 받으세요.',
    button: '수신 거부',
    done: '수신 거부되었어요',
    doneText: '더 이상 팁이나 혜택 메일을 보내지 않을게요. 마음이 바뀌었거나 이유를 알려 주고 싶다면 support@perlink.to로 메일 주세요.',
    bad: '이 링크는 사용할 수 없어요. support@perlink.to로 메일 주시면 목록에서 빼 드릴게요.',
    failed: '문제가 생겼어요. 다시 시도하시거나 support@perlink.to로 메일 주세요.',
  },
}

export default defineEventHandler(async (event) => {
  const method = event.method
  if (method !== 'GET' && method !== 'POST') throw createError({ statusCode: 405, statusMessage: 'Method not allowed' })
  const query = getQuery(event)
  const userId = String(query.u ?? '')
  const token = String(query.t ?? '')
  const db = getDB(event)

  const valid = await verifyUnsubscribe(event, userId, token)
  const profile = valid
    ? await db.prepare('SELECT language FROM profiles WHERE id = ?').bind(userId).first<{ language: string | null }>().catch(() => null)
    : null
  const lang = toAppLanguage(profile?.language)
  const words = WORDS[lang]

  setResponseHeader(event, 'Content-Type', 'text/html; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'no-store')
  setResponseHeader(event, 'X-Robots-Tag', 'noindex')
  const page = async (heading: string, bodyHtml: string) =>
    renderLayout({ layout: await getLayout(event), lang, title: words.title, heading, bodyHtml })

  if (!valid || !profile) return page(words.title, `<p style="margin:0 0 16px">${escapeHtml(words.bad)}</p>`)

  if (method === 'GET') {
    const action = `/api/email/unsubscribe?u=${encodeURIComponent(userId)}&t=${encodeURIComponent(token)}`
    return page(words.title, `<p style="margin:0 0 20px">${escapeHtml(words.ask)}</p>
<form method="post" action="${escapeHtml(action)}" style="margin:0"><button type="submit" style="padding:13px 26px;border:0;border-radius:999px;background:#0c0b0a;color:#ffffff;font-size:15px;font-weight:600;cursor:pointer">${escapeHtml(words.button)}</button></form>`)
  }

  // Keeps the first time they turned it off; fails until migration 0044 is applied
  const saved = await db.prepare('UPDATE profiles SET marketing_opt_out_at = COALESCE(marketing_opt_out_at, datetime(\'now\')) WHERE id = ?')
    .bind(userId).run().then(() => true, (error) => {
      console.error('[unsubscribe] could not save', error?.message)
      return false
    })
  if (!saved) {
    setResponseStatus(event, 500)
    return page(words.title, `<p style="margin:0 0 16px">${escapeHtml(words.failed)}</p>`)
  }
  return page(words.done, `<p style="margin:0 0 16px">${escapeHtml(words.doneText)}</p>`)
})
