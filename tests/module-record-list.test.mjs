import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scenario } from '../scripts/lib/runtime.mjs';
import { reviewText } from '../scripts/approval.mjs';
import { fixtureMedia, LIST_DEMO_ROWS } from '../scripts/fixture-module-list.mjs';

test('the revised review groups every scene under a chapter and explains plan differences', () => {
  const flow = scenario('module-record-list');
  const review = reviewText(flow);
  assert.equal(flow.chapters.length, 4);
  for (const chapter of flow.chapters) assert.ok(review.includes(chapter.title));
  for (const step of flow.steps) {
    assert.ok(flow.chapters.some(chapter => chapter.id === step.chapter));
    assert.ok(step.say && step.visual && step.caption);
  }
  assert.match(review, /اشتراک و دسترسی/);
});

test('fifteen synthetic customers cover every type of practice example', () => {
  assert.equal(LIST_DEMO_ROWS.length, 15);
  assert.equal(new Set(LIST_DEMO_ROWS.map(row => row.id)).size, 15);
  for (const key of ['is_locked', 'address', 'location']) {
    assert.ok(LIST_DEMO_ROWS.some(row => row[key]));
    assert.ok(LIST_DEMO_ROWS.some(row => !row[key]));
  }
  assert.ok(LIST_DEMO_ROWS.some(row => row.tags.length));
  assert.ok(LIST_DEMO_ROWS.some(row => !row.tags.length));
  assert.ok(LIST_DEMO_ROWS.some(row => !row.image_url));
  assert.deepEqual(new Set(LIST_DEMO_ROWS.filter(row => row.attachment).map(row => row.attachment)), new Set(['image', 'pdf']));
  for (const row of LIST_DEMO_ROWS.filter(row => row.image_url)) assert.ok(fixtureMedia.has(row.image_url));
  assert.match(fixtureMedia.get('/tutorial-media/customer-sample.pdf').body, /^%PDF-1\.4/);
});
