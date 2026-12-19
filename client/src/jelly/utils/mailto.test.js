import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMailto } from './mailto.js';

test('mailto encodes subject and body, including reserved characters', () => {
  const uri = buildMailto('me@example.com', 'IoT / edge', 'Hi & hello?\nline=2#x');
  assert.ok(uri.startsWith('mailto:me@example.com?subject='));
  const params = new URLSearchParams(uri.split('?')[1]);
  assert.equal(params.get('subject'), 'Project enquiry: IoT / edge');
  assert.match(params.get('body'), /^Hi & hello\?\nline=2#x\n\n/);
  assert.equal(uri.split('?')[1].split('&').length, 2, 'no unescaped & leaks into the query');
});

test('empty message falls back to a greeting', () => {
  const params = new URLSearchParams(buildMailto('a@b.c', 'Other', '   ').split('?')[1]);
  assert.match(params.get('body'), /^Hi Ammer,/);
});
