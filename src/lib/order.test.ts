import { afterEach, describe, expect, it, vi } from 'vitest'
import { newOrderId, normalisePhone, orderMessage, sendOrder, whatsappUrl, type Order } from './order'

const order: Order = {
  id: 'CT-TEST', name: 'Rahim', phone: '+8801712345678', point: 'MV Test, Jetty 5', payment: 'bkash', note: 'Call first', total: 8720,
  lines: [{ slug: 'a', name: 'Lifebuoy', size: '750 mm', colour: 'Orange', qty: 2, unit: 'piece', price: 4250 }, { slug: 'b', name: 'Rope', size: '', colour: '', qty: 1, unit: 'metre', price: 220 }],
}
afterEach(() => vi.unstubAllGlobals())

describe('normalisePhone', () => {
  it.each(['01712345678', '+8801712345678', '8801712345678', '01712-345 678', '০১৭১২৩৪৫৬৭৮'])('accepts %s', (n) => expect(normalisePhone(n)).toBe('+8801712345678'))
  it.each(['', '0171234567', '017123456789', '01212345678', '+14155550123', '1712345678', 'abc'])('rejects %s', (n) => expect(normalisePhone(n)).toBeNull())
})

describe('order', () => {
  it('writes every detail into the message', () => {
    const m = orderMessage(order)
    for (const s of ['CT-TEST', 'Lifebuoy (750 mm, Orange)', '2 piece × ৳4,250 = ৳8,500', 'Rope\n', '৳8,720', 'Rahim', '+8801712345678', 'MV Test, Jetty 5', 'bKash', 'Call first']) expect(m).toContain(s)
  })
  it('encodes the WhatsApp link', () => {
    const u = new URL(whatsappUrl('a & b\n#1', '8801712345678'))
    expect(u.pathname).toBe('/8801712345678')
    expect(u.searchParams.get('text')).toBe('a & b\n#1')
  })
  it('makes order numbers', () => expect(newOrderId(new Date('2027-01-02T00:00:00Z'))).toMatch(/^CT-270102-[A-Z2-9]{5}$/))
  it('is saved only when the sheet says ok', async () => {
    expect(await sendOrder(order, '')).toBe(false)
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ok: true })))
    expect(await sendOrder(order, 'https://x')).toBe(true)
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ok: false })))
    expect(await sendOrder(order, 'https://x')).toBe(false)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await sendOrder(order, 'https://x')).toBe(false)
  })
})
