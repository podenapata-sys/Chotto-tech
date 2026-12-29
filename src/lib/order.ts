import { site } from '../config/site'

export interface OrderLine { slug: string; name: string; size: string; colour: string; qty: number; unit: string; price: number }
export interface Order {
  id: string
  name: string
  phone: string
  point: string
  payment: 'cod' | 'bkash'
  note: string
  lines: OrderLine[]
  total: number
}

/** Accepts 01…, 8801…, +8801… with spaces, dashes or Bangla digits. Returns +8801XXXXXXXXX or null. */
export function normalisePhone(input: string): string | null {
  const ascii = input.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/[\s\-().]/g, '')
  const m = /^(?:\+?88)?(01[3-9]\d{8})$/.exec(ascii)
  return m ? `+88${m[1]}` : null
}

export function newOrderId(now = new Date()): string {
  const day = now.toISOString().slice(2, 10).replaceAll('-', '')
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('')
  return `CT-${day}-${rand}`
}

const taka = (n: number) => `৳${n.toLocaleString('en-IN')}`

/** The WhatsApp text stays in English so the shop always gets the same format. */
export function orderMessage(o: Order): string {
  const lines = o.lines.map((l, i) => {
    const opts = [l.size, l.colour].filter(Boolean).join(', ')
    return `${i + 1}. ${l.name}${opts ? ` (${opts})` : ''}\n   ${l.qty} ${l.unit} × ${taka(l.price)} = ${taka(l.qty * l.price)}`
  })
  return [
    `*New order ${o.id}*`, '', ...lines, '',
    `*Total: ${taka(o.total)}* (delivery not included)`, '',
    `Name: ${o.name}`, `Phone: ${o.phone}`, `Deliver to: ${o.point}`,
    `Payment: ${o.payment === 'cod' ? 'Cash on delivery' : 'bKash'}`,
    ...(o.note ? [`Note: ${o.note}`] : []),
  ].join('\n')
}

/** Without a number, WhatsApp opens and asks who to send to. Handy for the demo. */
export const whatsappUrl = (text: string, number = site.whatsapp) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`

/** True only when the Google Sheet script confirms that it saved the order. */
export async function sendOrder(o: Order, url = site.orderWebhook): Promise<boolean> {
  if (!url) return false
  try {
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    // keepalive lets the request finish even when WhatsApp takes over the phone.
    const res = await fetch(url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) })
    const data: unknown = await res.json()
    return res.ok && typeof data === 'object' && data !== null && 'ok' in data && data.ok === true
  } catch {
    return false
  }
}
