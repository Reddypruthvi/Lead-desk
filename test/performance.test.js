
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('lead listing uses a constant number of database queries', async () => {
  const t = await startTestServer();

  try {
    addUser(t.db, {
      id: 1,
      role: 'admin',
      team: 'sales'
    });

    const insert = t.db.prepare(`
      INSERT INTO leads (name, email, message, owner_id)
      VALUES (?, ?, ?, ?)
    `);

    for (let i = 0; i < 100; i++) {
      insert.run(
        `Lead ${i}`,
        `lead${i}@example.com`,
        'Test enquiry',
        1
      );
    }

    t.db.prepare(`
      INSERT INTO notes (lead_id, author_id, body, content)
      VALUES (?, ?, ?, ?)
    `).run(1, 1, 'Test note', 'Test note');

    let queries = 0;
    const originalPrepare = t.db.prepare.bind(t.db);

    t.db.prepare = (...args) => {
      queries++;
      return originalPrepare(...args);
    };

    const res = await t.request('/api/leads', {
      userId: 1
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 100);

    const first = res.body.find(lead => lead.id === 1);
    const second = res.body.find(lead => lead.id === 2);

    assert.equal(first.owner_name, 'User 1');
    assert.equal(first.notes_count, 1);
    assert.equal(second.notes_count, 0);

    assert.ok(
      queries <= 2,
      `Expected at most 2 queries, received ${queries}`
    );
  } finally {
    await t.close();
    t.db.close();
  }
});
