import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeCycleTime } from '../services/cycleTime.js';

function move(taskId, status, hour, id = hour) {
    return {
        id, task_id: taskId, action: 'moved', field: 'status',
        new_value: status, created_at: new Date(hour * 3_600_000),
    };
}

test('demo tasks 5–8 take 4, 3, 4 and 4 days, while task 4 is still open', () => {
    const events = [move(4, 'in_progress', -4 * 24)];
    for (const [taskId, start, end] of [[5, 25, 21], [6, 18, 15], [7, 12, 8], [8, 5, 1]]) {
        events.push(move(taskId, 'in_progress', -start * 24), move(taskId, 'done', -end * 24));
    }
    assert.deepEqual(summarizeCycleTime(events), { count: 4, averageHours: 90, medianHours: 96 });
});

test('uses the first start and final completion even with newest events first', () => {
    const events = [
        move(1, 'done', 14.5), move(1, 'in_progress', 12),
        move(1, 'done', 7), move(1, 'in_progress', 2),
    ];
    assert.deepEqual(summarizeCycleTime(events), { count: 1, averageHours: 12.5, medianHours: 12.5 });
});

test('distinguishes missing data from zero elapsed time', () => {
    const empty = { count: 0, averageHours: null, medianHours: null };
    assert.deepEqual(summarizeCycleTime([]), empty);
    assert.deepEqual(summarizeCycleTime([
        move(1, 'done', 5), move(2, 'in_progress', 2),
        move(null, 'in_progress', 1), move(null, 'done', 4),
        { ...move(2, 'done', 3), action: 'commented', field: null },
    ]), empty);
    assert.deepEqual(summarizeCycleTime([
        move(3, 'done', 1, 2), move(3, 'in_progress', 1, 1),
    ]), { count: 1, averageHours: 0, medianHours: 0 });
});

test('excludes a task reopened in the same second as completion', () => {
    const events = [
        move(1, 'in_progress', 1, 1), move(1, 'todo', 2, 3), move(1, 'done', 2, 2),
    ];
    assert.equal(summarizeCycleTime(events).count, 0);
});

test('sorts hours numerically and averages the middle pair for even counts', () => {
    const events = [10, 3, 2, 25].flatMap((hours, id) => [
        move(id + 1, 'in_progress', 0), move(id + 1, 'done', hours),
    ]);
    assert.equal(summarizeCycleTime(events).medianHours, 6.5);
    assert.equal(summarizeCycleTime(events.slice(0, 6)).medianHours, 3);
});
