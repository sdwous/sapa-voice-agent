// Tiny JSON-file store: orders, bookings, call summaries.
// Zero dependencies; safe for a single-process demo deployment.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export class Store {
  constructor(path = process.env.SAPA_STORE || './data/store.json') {
    this.path = path;
    this.data = { orders: [], bookings: [], calls: [] };
    if (existsSync(path)) {
      try { this.data = { ...this.data, ...JSON.parse(readFileSync(path, 'utf8')) }; }
      catch { /* corrupted file -> start clean, never crash a live call */ }
    }
  }
  save() {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(this.data, null, 2));
  }
  addOrder(order) {
    const rec = { id: `ORD-${1000 + this.data.orders.length + 1}`, at: new Date().toISOString(), ...order };
    this.data.orders.push(rec); this.save(); return rec;
  }
  addBooking(booking) {
    const rec = { id: `BKG-${1000 + this.data.bookings.length + 1}`, at: new Date().toISOString(), ...booking };
    this.data.bookings.push(rec); this.save(); return rec;
  }
  addCall(call) { this.data.calls.push(call); this.save(); }
  slotTaken(date, time) {
    return this.data.bookings.some(b => b.date === date && b.time === time && b.status !== 'cancelled');
  }
}
