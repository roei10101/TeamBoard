// Pass the full activity history for the team's tasks in the reporting period.
// mysql2 returns activity_log.created_at (DATETIME) as a Date.
export function summarizeCycleTime(events) {
    const tasks = new Map();
    for (const event of events) {
        const { task_id, action, field, new_value, created_at } = event;
        if (task_id == null || action !== 'moved' || field !== 'status') continue;

        const time = created_at?.getTime();
        if (!Number.isFinite(time)) continue;

        const task = tasks.get(task_id) ?? { start: Infinity, latest: null };
        if (new_value === 'in_progress') {
            task.start = Math.min(task.start, time);
        }
        // The log can arrive in either order. IDs break ties within one second.
        const last = task.latest;
        if (!last || time > last.time || (time === last.time && Number(event.id) > Number(last.id))) {
            task.latest = { time, id: event.id, status: new_value };
        }
        tasks.set(task_id, task);
    }

    const durations = [];
    for (const { start, latest } of tasks.values()) {
        if (latest.status === 'done' && Number.isFinite(start)) {
            durations.push((latest.time - start) / 3_600_000);
        }
    }

    const count = durations.length;
    if (!count) return { count: 0, averageHours: null, medianHours: null };

    durations.sort((a, b) => a - b);
    const middle = Math.floor(count / 2);
    const medianHours = count % 2 === 1
        ? durations[middle]
        : (durations[middle - 1] + durations[middle]) / 2;
    const averageHours = durations.reduce((sum, hours) => sum + hours, 0) / count;
    return { count, averageHours, medianHours };
}
