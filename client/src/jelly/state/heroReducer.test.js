import test from 'node:test';
import assert from 'node:assert/strict';
import { heroReducer, initialHeroState, focusedRole, MAX_MODULES } from './heroReducer.js';
import { ROLE_IDS, ROLES, STACKS, PIECE_ORDER, nextRoleId, nextPiece, pieceInfo } from '../data/roles.js';

const run = (actions, state = initialHeroState) => actions.reduce(heroReducer, state);

test('every role and stack has a theme and shape', () => {
  for (const id of ROLE_IDS) {
    const r = ROLES[id];
    assert.ok(r.label && r.description && r.word, id);
    assert.match(r.theme.canvas, /^#[0-9A-F]{6}$/i);
    assert.equal(r.shape.scale.length, 3);
  }
  for (const id of PIECE_ORDER) {
    const p = pieceInfo(id);
    assert.ok(p?.short, id);
    assert.match(p.theme.resin, /^#[0-9A-F]{6}$/i);
    assert.equal(p.shape.scale.length, 3);
  }
  assert.ok(Object.keys(STACKS).length >= 6);
});

test('nextRoleId wraps both ways', () => {
  assert.equal(nextRoleId(ROLE_IDS.at(-1)), ROLE_IDS[0]);
  assert.equal(nextRoleId(ROLE_IDS[0], -1), ROLE_IDS.at(-1));
});

test('nextPiece skips taken pieces', () => {
  assert.equal(nextPiece('flutter', 1, ['rust']), 'python');
  assert.equal(nextPiece('flutter', -1), PIECE_ORDER.at(-1));
});

test('detach creates exactly one module per action and selects it', () => {
  const s = run([{ type: 'DETACH' }]);
  assert.equal(s.modules.length, 1);
  assert.equal(s.activeModuleId, s.modules[0].id);
  assert.equal(s.modules[0].roleId, 'flutter');
  assert.notEqual(s.modules[0].roleId, s.mainRole);
});

test('the cap is eight; pieces get distinct stacks and slots', () => {
  assert.equal(MAX_MODULES, 8);
  const s = run(Array(MAX_MODULES + 3).fill({ type: 'DETACH' }));
  assert.equal(s.modules.length, MAX_MODULES);
  assert.equal(new Set(s.modules.map((m) => m.roleId)).size, MAX_MODULES);
  assert.ok(!s.modules.some((m) => m.roleId === s.mainRole));
  assert.deepEqual(s.modules.map((m) => m.slot).sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.match(s.status, /Merge one back/);
});

test('the first pieces are the stacks, not the disciplines', () => {
  const s = run(Array(6).fill({ type: 'DETACH' }));
  assert.deepEqual(s.modules.map((m) => m.roleId), ['flutter', 'rust', 'python', 'csharp', 'web', 'desktop']);
});

test('cycling a selected piece leaves the main role and other pieces alone', () => {
  let s = run([{ type: 'DETACH' }, { type: 'DETACH' }]);
  const [a, b] = s.modules;
  s = heroReducer(s, { type: 'SELECT_MODULE', id: a.id });
  s = heroReducer(s, { type: 'CYCLE' });
  assert.equal(s.mainRole, initialHeroState.mainRole);
  assert.equal(s.modules.find((m) => m.id === b.id).roleId, b.roleId);
  const now = s.modules.find((m) => m.id === a.id).roleId;
  assert.notEqual(now, a.roleId);
  assert.notEqual(now, b.roleId, 'never duplicates another piece');
  assert.equal(focusedRole(s), now);
});

test('cycling with nothing selected changes the main role', () => {
  const s = run([{ type: 'CYCLE' }]);
  assert.equal(s.mainRole, nextRoleId(initialHeroState.mainRole));
});

test('return removes the right piece and frees its slot', () => {
  let s = run([{ type: 'DETACH' }, { type: 'DETACH' }, { type: 'DETACH' }]);
  const middle = s.modules[1];
  s = heroReducer(s, { type: 'RETURN_MODULE', id: middle.id });
  assert.equal(s.modules.length, 2);
  assert.ok(!s.modules.some((m) => m.id === middle.id));
  s = heroReducer(s, { type: 'DETACH' });
  assert.equal(s.modules.find((m) => m.id === s.activeModuleId).slot, middle.slot);
});

test('returning unknown ids is a no-op; reassemble clears everything', () => {
  let s = run([{ type: 'DETACH' }]);
  assert.equal(heroReducer(s, { type: 'RETURN_MODULE', id: 'nope' }), s);
  s = heroReducer(s, { type: 'REASSEMBLE' });
  assert.deepEqual(s.modules, []);
  assert.equal(s.activeModuleId, null);
});

test('selecting a missing piece clears selection', () => {
  const s = run([{ type: 'DETACH' }, { type: 'SELECT_MODULE', id: 'missing' }]);
  assert.equal(s.activeModuleId, null);
});

test('DETACH with a screen deck pulls its pieces in order, then stops', () => {
  const order = ['a', 'b'];
  let s = heroReducer(initialHeroState, { type: 'DETACH', order });
  s = heroReducer(s, { type: 'DETACH', order });
  assert.deepEqual(
    s.modules.map((m) => m.roleId),
    ['a', 'b'],
  );
  const full = heroReducer(s, { type: 'DETACH', order });
  assert.equal(full.modules.length, 2);
  assert.match(full.status, /Everything is already out/);
});

test('DETACH with a deck does not skip the main role', () => {
  const s = heroReducer(initialHeroState, { type: 'DETACH', order: ['ai', 'vision'] });
  assert.equal(s.modules[0].roleId, 'ai');
});

test('every home and expertise piece has a theme and shape', async () => {
  const { MOMENT_IDS, EXPERTISE_IDS } = await import('../data/roles.js');
  for (const id of [...MOMENT_IDS, ...EXPERTISE_IDS]) {
    const p = pieceInfo(id);
    assert.ok(p?.theme?.resin && p?.shape?.scale, id);
  }
});

test('a long deck pulls out every piece, past the default cap of eight', async () => {
  const { PROJECT_PIECES, CATEGORY_IDS, pieceInfo } = await import('../data/roles.js');
  const WORK_IDS = [...Object.keys(PROJECT_PIECES), ...CATEGORY_IDS];
  assert.ok(WORK_IDS.length > MAX_MODULES);
  const s = run(Array(WORK_IDS.length + 2).fill({ type: 'DETACH', order: WORK_IDS }));
  assert.equal(s.modules.length, WORK_IDS.length);
  assert.deepEqual(new Set(s.modules.map((m) => m.roleId)), new Set(WORK_IDS));
  WORK_IDS.forEach((id) => {
    assert.ok(pieceInfo(id)?.theme && pieceInfo(id)?.shape, id);
  });
});
