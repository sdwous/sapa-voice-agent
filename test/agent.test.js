import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Agent } from '../src/agent.js';
import { makeTools } from '../src/tools.js';
import { Store } from '../src/store.js';

const fresh = () => {
  const store = new Store('/tmp/sapa-test-' + Math.random() + '.json');
  const sent = [];
  const tools = makeTools(store, async (to, body) => sent.push({ to, body }));
  return { store, tools, sent, agent: new Agent(tools, { apiKey: null }) };
};

test('demo brain: menu + hours', async () => {
  const { agent } = fresh();
  assert.match(await agent.reply('what is on the menu?'), /Nasi Ayam Geprek/);
  assert.match(await agent.reply('jam berapa buka?'), /08:00/);
});

test('demo brain: full order flow with SMS confirmation', async () => {
  const { agent, store, sent } = fresh();
  assert.match(await agent.reply('I want to order 2 nasi ayam and 1 es teh'), /Got it/);
  const done = await agent.reply('yes confirm', { from: '+6281234567890' });
  assert.match(done, /Order confirmed/);
  assert.match(done, /Rp41\.000/); // 2*18000 + 5000
  assert.equal(store.data.orders.length, 1);
  assert.equal(sent.length, 1);
  assert.match(sent[0].body, /ORD-1001/);
});

test('demo brain: booking flow + double-booking rejected', async () => {
  const { agent, store } = fresh();
  assert.match(await agent.reply('book a table tomorrow at 19:00 for 4'), /available/);
  assert.match(await agent.reply('yes', { from: '+14155550123' }), /Booked/);
  assert.equal(store.data.bookings.length, 1);
  const again = await agent.reply('book a table tomorrow at 19:00 for 2');
  assert.match(again, /already booked/);
});

test('demo brain: Bahasa Indonesia order', async () => {
  const { agent, store } = fresh();
  assert.match(await agent.reply('saya mau pesan 1 mie goreng'), /Siap/);
  assert.match(await agent.reply('ya konfirmasi'), /Order confirmed/);
  assert.equal(store.data.orders[0].total, 20000);
});

test('LLM mode: tool call loop executes real order', async () => {
  const { store, tools } = fresh();
  let hop = 0;
  const fakeFetch = async () => ({
    ok: true,
    json: async () => hop++ === 0
      ? { choices: [{ message: { role: 'assistant', content: null, tool_calls: [
          { id: 'c1', type: 'function', function: { name: 'place_order',
            arguments: JSON.stringify({ items: [{ name: 'Soto Ayam', qty: 3 }], name: 'Ana' }) } }] } }] }
      : { choices: [{ message: { role: 'assistant', content: 'Done, three Soto Ayam confirmed.' } }] },
  });
  const agent = new Agent(tools, { apiKey: 'test', fetch: fakeFetch });
  assert.match(await agent.reply('three soto ayam please', { from: '+1' }), /confirmed/);
  assert.equal(store.data.orders[0].total, 51000);
});
