
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('stats counts existing leads for the current IST day', async () => {
  const t = await startTestServer({
    clock: () => new Date('2026-12-22T03:30:00.000Z')
  });

  try {
    const insert = t.db.prepare(
      `INSERT INTO leads (name, email, message, created_at)
       VALUES (?, ?, ?, ?)`
    );

    insert.run(
      'Lead 1', 'one@example.com', 'Hello',
      '2026-12-21T18:30:00.000Z'
    );

    insert.run(
      'Lead 2', 'two@example.com', 'Hello',
      '2026-12-22T02:00:00.000Z'
    );

    insert.run(
      'Yesterday', 'old@example.com', 'Hello',
      '2026-12-21T18:29:59.999Z'
    );

    insert.run(
      'Tomorrow', 'next@example.com', 'Hello',
      '2026-12-22T18:30:00.000Z'
    );

    const res = await t.request('/api/stats');

    assert.equal(res.status, 200);
    assert.equal(res.body.leadsToday, 2);
  } finally {
    await t.close();
    t.db.close();
  }
});
