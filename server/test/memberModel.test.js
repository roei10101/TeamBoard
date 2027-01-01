import test from 'node:test';
import assert from 'node:assert/strict';
import { planMemberChange } from '../models/memberModel.js';

// Team 1 from the seed: Roei (2) is the only manager
const oneManager = [
    { user_id: 2, role: 'manager' },
    { user_id: 3, role: 'member' },
    { user_id: 4, role: 'member' },
];

const twoManagers = [
    { user_id: 2, role: 'manager' },
    { user_id: 3, role: 'manager' },
    { user_id: 4, role: 'member' },
];

test('a user who is not in the team -> not_found', () => {
    assert.equal(planMemberChange(oneManager, 99, 'manager'), 'not_found');
    assert.equal(planMemberChange(oneManager, 99, null), 'not_found');
});

test('the last manager cannot be demoted or removed -> last_manager', () => {
    assert.equal(planMemberChange(oneManager, 2, 'member'), 'last_manager');
    assert.equal(planMemberChange(oneManager, 2, null), 'last_manager');
});

test('a manager can be demoted or removed while another manager is left', () => {
    assert.equal(planMemberChange(twoManagers, 2, 'member'), 'ok');
    assert.equal(planMemberChange(twoManagers, 3, null), 'ok');
});

test('a member can be promoted or removed', () => {
    assert.equal(planMemberChange(oneManager, 3, 'manager'), 'ok');
    assert.equal(planMemberChange(oneManager, 4, null), 'ok');
});

test('giving a member the role they already have -> unchanged', () => {
    assert.equal(planMemberChange(oneManager, 3, 'member'), 'unchanged');
    // Even for the last manager: keeping the role does not break the rule
    assert.equal(planMemberChange(oneManager, 2, 'manager'), 'unchanged');
});

test('two managers demoting each other one after the other: the second gets last_manager', () => {
    // What the FOR UPDATE lock guarantees - the second call sees the first change
    assert.equal(planMemberChange(twoManagers, 2, 'member'), 'ok');
    const afterFirst = twoManagers.map((m) => (m.user_id === 2 ? { ...m, role: 'member' } : m));
    assert.equal(planMemberChange(afterFirst, 3, 'member'), 'last_manager');
});
