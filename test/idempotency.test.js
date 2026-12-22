
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('duplicate submissions create one lead and one email', async () => {
  const t = await startTestServer();

  try {
    const body = {
      name: 'Test Customer',
      email: 'customer@example.com',
      message: 'Interested in your services',
      team: 'sales',
      submission_id: 'submission-123'
    };

    const responses = await Promise.all([
      t.request('/api/leads', {
        method: 'POST', body
      }),
      t.request('/api/leads', {
        method: 'POST', body
      }),
      t.request('/api/leads', {
        method: 'POST', body
      })
    ]);

    const leads = t.db.prepare(`
      SELECT COUNT(*) AS count FROM leads
    `).get();

    const emails = t.db.prepare(`
      SELECT COUNT(*) AS count FROM outbox
    `).get();

    assert.equal(leads.count, 1);
    assert.equal(emails.count, 1);

    for (const response of responses) {
      assert.ok([200, 201].includes(response.status));

      assert.equal(
        response.body.id,
        responses[0].body.id
      );
    }
  } finally {
    await t.close();
    t.db.close();
  }
});
