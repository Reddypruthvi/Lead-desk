
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';

test('migration restores missing note content', () => {
  const db = openDb(':memory:');

  try {
    migrate(db);

    db.prepare(`
      INSERT INTO users (id, name, email, role, team)
      VALUES (1, 'Test User', 'test@example.com', 'admin', 'sales')
    `).run();

    db.prepare(`
      INSERT INTO leads (id, name, email, message)
      VALUES (1, 'Test Lead', 'lead@example.com', 'Enquiry')
    `).run();

    const insertNote = db.prepare(`
      INSERT INTO notes
        (lead_id, author_id, body, content)
      VALUES (?, ?, ?, ?)
    `);

    insertNote.run(1, 1, 'Old customer note', null);

    insertNote.run(
      1, 1, 'Old text', 'Updated text'
    );

    db.prepare(`
      DELETE FROM schema_migrations
      WHERE name = '004_restore_notes_content.sql'
    `).run();

    migrate(db);

    const notes = db.prepare(`
      SELECT content FROM notes ORDER BY id
    `).all();

    assert.equal(notes[0].content, 'Old customer note');
    assert.equal(notes[1].content, 'Updated text');

  } finally {
    db.close();
  }
});
