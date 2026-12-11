// Tools the voice agent can call mid-conversation. Each returns a short
// spoken-friendly string plus structured data for the call summary.
import { BUSINESS, rupiah } from './business.js';

export function makeTools(store, sms) {
  const findItem = q => {
    const s = String(q).toLowerCase().trim();
    const words = s.split(/\s+/).filter(w => w.length > 2);
    return BUSINESS.menu.find(m => m.id === s || m.name.toLowerCase() === s)
        || BUSINESS.menu.find(m => m.name.toLowerCase().includes(s))
        || BUSINESS.menu.find(m => words.every(w => m.name.toLowerCase().includes(w)))
        || BUSINESS.menu.find(m => words.some(w => w.length > 3 && m.name.toLowerCase().includes(w)));
  };

  return {
    get_menu() {
      const lines = BUSINESS.menu.map(m => `${m.name}, ${rupiah(m.price)}`).join('; ');
      return { say: `Today we have: ${lines}.`, data: { menu: BUSINESS.menu } };
    },
    get_hours() {
      return { say: `We are open ${BUSINESS.hours.days}, from ${BUSINESS.hours.open} to ${BUSINESS.hours.close}.` };
    },
    check_slot({ date, time }) {
      if (!BUSINESS.slots.includes(time))
        return { say: `We take table bookings at ${BUSINESS.slots.join(', ')}. Which time suits you?`, data: { ok: false } };
      const taken = store.slotTaken(date, time);
      return taken
        ? { say: `Sorry, ${time} on ${date} is already booked. Another time?`, data: { ok: false } }
        : { say: `Good news, ${time} on ${date} is available.`, data: { ok: true } };
    },
    async place_order({ items, name, phone }) {
      const resolved = [];
      for (const it of items || []) {
        const item = findItem(it.name || it.id || '');
        if (!item) return { say: `Sorry, I could not find "${it.name}" on the menu. Could you repeat it?`, data: { ok: false } };
        resolved.push({ id: item.id, name: item.name, qty: Math.max(1, it.qty || 1), price: item.price });
      }
      if (!resolved.length) return { say: 'What would you like to order?', data: { ok: false } };
      const total = resolved.reduce((s, i) => s + i.price * i.qty, 0);
      const order = store.addOrder({ items: resolved, total, name: name || 'guest', phone: phone || null, status: 'confirmed' });
      const summary = resolved.map(i => `${i.qty} ${i.name}`).join(', ');
      if (phone && sms) await sms(phone,
        `${BUSINESS.name}: order ${order.id} confirmed - ${summary}. Total ${rupiah(total)}. Ready in about 20 minutes. Thank you!`);
      return {
        say: `Order confirmed: ${summary}. Total ${rupiah(total)}. Your order number is ${order.id}, ready in about twenty minutes.` +
             (phone ? ' I have sent the details by SMS.' : ''),
        data: { ok: true, order },
      };
    },
    async book_table({ date, time, partySize, name, phone }) {
      if (!BUSINESS.slots.includes(time))
        return { say: `We take bookings at ${BUSINESS.slots.join(', ')}. Which time?`, data: { ok: false } };
      if (partySize > BUSINESS.maxParty)
        return { say: `For more than ${BUSINESS.maxParty} guests please call us directly.`, data: { ok: false } };
      if (store.slotTaken(date, time))
        return { say: `Sorry, ${time} on ${date} just got booked. Another time?`, data: { ok: false } };
      const booking = store.addBooking({ date, time, partySize, name: name || 'guest', phone: phone || null, status: 'confirmed' });
      if (phone && sms) await sms(phone,
        `${BUSINESS.name}: table booked ${date} ${time}, ${partySize} guests, ref ${booking.id}. See you soon!`);
      return {
        say: `Booked: table for ${partySize} on ${date} at ${time}, reference ${booking.id}.` +
             (phone ? ' Confirmation sent by SMS.' : ''),
        data: { ok: true, booking },
      };
    },
  };
}

// OpenAI-style function schemas (also understood by most compatible APIs).
export const TOOL_SCHEMAS = [
  { type: 'function', function: { name: 'get_menu', description: 'List today\'s menu with prices', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'get_hours', description: 'Opening hours', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'check_slot', description: 'Check if a table slot is free', parameters: { type: 'object', properties: {
      date: { type: 'string', description: 'YYYY-MM-DD' }, time: { type: 'string', description: 'HH:MM 24h' } }, required: ['date', 'time'] } } },
  { type: 'function', function: { name: 'place_order', description: 'Place a food order for pickup', parameters: { type: 'object', properties: {
      items: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, qty: { type: 'integer' } }, required: ['name'] } },
      name: { type: 'string' }, phone: { type: 'string', description: 'caller phone for SMS confirmation' } }, required: ['items'] } } },
  { type: 'function', function: { name: 'book_table', description: 'Book a table', parameters: { type: 'object', properties: {
      date: { type: 'string', description: 'YYYY-MM-DD' }, time: { type: 'string', description: 'HH:MM 24h' },
      partySize: { type: 'integer' }, name: { type: 'string' }, phone: { type: 'string' } },
      required: ['date', 'time', 'partySize'] } } },
];
