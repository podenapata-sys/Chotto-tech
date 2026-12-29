/**
 * Chotto Tech: saves website orders to a Google Sheet and emails the owner.
 *
 * SETUP (once, free)
 * 1. Create a Google Sheet. Open Extensions > Apps Script.
 * 2. Delete the sample code, paste this file, and set OWNER_EMAIL below.
 * 3. Choose "setup" in the toolbar, click Run, and allow access. You get a test email.
 * 4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 5. Copy the web app URL (ends in /exec) into VITE_ORDER_WEBHOOK, then redeploy the website.
 * After changing this code: Deploy > Manage deployments > Edit > Version: New version.
 *
 * The web address is public, so anyone could send a fake order, and prices come from the
 * customer's browser. Check the total and phone the customer before you ship.
 */
const OWNER_EMAIL = 'your-email@example.com' // PLACEHOLDER
const SHEET_NAME = 'Orders'
const HEADERS = ['Received', 'Order no.', 'Status', 'Name', 'Phone', 'Ship / delivery point', 'Payment', 'Items', 'Total (BDT)', 'Note']

function setup() {
  getSheet_()
  MailApp.sendEmail(OWNER_EMAIL, 'Chotto Tech order emails work', 'New website orders will arrive at this address.')
}

function doGet() {
  return json_({ ok: true, message: 'Order service is running' })
}

function doPost(e) {
  let order
  try {
    order = readOrder_(e)
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) })
  }

  const lock = LockService.getScriptLock()
  try {
    lock.waitLock(20000)
    const sheet = getSheet_()
    // The same order sent twice is stored once.
    const last = sheet.getLastRow()
    const known = last > 1 && sheet.getRange(2, 2, last - 1, 1).getValues().some(function (r) { return r[0] === order.id })
    if (known) return json_({ ok: true, id: order.id })
    sheet.appendRow([new Date(), order.id, 'New', order.name, order.phone, order.point, order.payment, order.items, order.total, order.note].map(safe_))
    SpreadsheetApp.flush()
  } catch (err) {
    console.error(err)
    return json_({ ok: false, error: 'Could not save the order' })
  } finally {
    lock.releaseLock()
  }

  // The order is saved. A mail problem (for example the daily limit) must not lose it.
  try {
    MailApp.sendEmail(OWNER_EMAIL, 'New order ' + order.id + ' (BDT ' + order.total + ')', [
      'Order: ' + order.id, 'Name: ' + order.name, 'Phone: ' + order.phone, 'Deliver to: ' + order.point,
      'Payment: ' + order.payment, 'Note: ' + (order.note || '-'), '', order.items, '', 'Total: BDT ' + order.total + ' (delivery not included)',
      '', 'Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    ].join('\n'))
  } catch (err) {
    console.error(err)
  }
  return json_({ ok: true, id: order.id })
}

function readOrder_(e) {
  const raw = e && e.postData && e.postData.contents
  if (!raw || raw.length > 60000) throw new Error('Bad request')
  const o = JSON.parse(raw)
  if (!/^CT-\d{6}-[A-Z2-9]{5}$/.test(o.id)) throw new Error('Bad order number')
  if (!/^\+8801[3-9]\d{8}$/.test(o.phone)) throw new Error('Bad phone')
  if (!Array.isArray(o.lines) || !o.lines.length || o.lines.length > 200) throw new Error('No items')
  const name = text_(o.name, 120), point = text_(o.point, 120)
  if (!name || !point) throw new Error('Missing details')

  let total = 0
  const items = o.lines.map(function (l) {
    const qty = Number(l.qty), price = Number(l.price)
    if (!(qty >= 1 && qty <= 9999 && price > 0)) throw new Error('Bad item')
    total += qty * price
    const options = [text_(l.size, 60), text_(l.colour, 60)].filter(String).join(', ')
    return qty + ' ' + text_(l.unit, 20) + ' x ' + text_(l.name, 120) + (options ? ' (' + options + ')' : '') + ' @ ' + price
  }).join('\n')
  return { id: o.id, name: name, phone: o.phone, point: point, payment: o.payment === 'bkash' ? 'bKash' : 'Cash on delivery', note: text_(o.note, 500), items: items, total: total }
}

function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = book.getSheetByName(SHEET_NAME)
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME)
    sheet.appendRow(HEADERS)
    sheet.setFrozenRows(1)
  }
  return sheet
}

function text_(v, max) { return String(v == null ? '' : v).trim().slice(0, max) }

/** Stops customer text such as "=IMPORTXML(...)" or "+880..." from running as a formula. */
function safe_(v) { return typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : v }

function json_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON) }
