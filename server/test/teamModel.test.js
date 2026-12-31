import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTeamInput, toTeamSummary } from '../models/teamModel.js';

test('normalizeTeamInput trims the name and the description', () => {
    assert.deepEqual(
        normalizeTeamInput({ name: '  Web team ', description: ' Final project  ' }),
        { name: 'Web team', description: 'Final project' }
    );
});

test('normalizeTeamInput stores a missing, null or blank description as NULL', () => {
    for (const description of [undefined, null, '', '   ']) {
        assert.deepEqual(
            normalizeTeamInput({ name: 'Web team', description }),
            { name: 'Web team', description: null },
            JSON.stringify(description)
        );
    }
});

test('toTeamSummary turns MySQL counters into numbers', () => {
    const created = new Date('2026-12-20T10:00:00Z');
    const row = {
        id: 1, name: 'Web team', description: null, owner_id: 2, created_at: created,
        my_role: 'manager', member_count: 4, open_tasks: '4', my_tasks: '1', overdue_tasks: '1',
    };
    assert.deepEqual(toTeamSummary(row), {
        id: 1, name: 'Web team', description: null, owner_id: 2, created_at: created,
        my_role: 'manager', member_count: 4, open_tasks: 4, my_tasks: 1, overdue_tasks: 1,
    });
});

test('toTeamSummary reports 0 for a team without tasks (SUM over no rows is NULL)', () => {
    const summary = toTeamSummary({
        id: 3, name: 'New team', description: null, owner_id: 5, created_at: null,
        my_role: 'member', member_count: 1, open_tasks: null, my_tasks: null, overdue_tasks: null,
    });
    assert.equal(summary.open_tasks, 0);
    assert.equal(summary.my_tasks, 0);
    assert.equal(summary.overdue_tasks, 0);
    assert.equal(summary.member_count, 1);
});
