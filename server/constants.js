// constants.js - domain values shared by validation, models and controllers.
// Must match the ENUMs in database/schema.sql.

export const TASK_STATUSES = ['todo', 'in_progress', 'done'];
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const TEAM_ROLES = ['manager', 'member'];
export const SYSTEM_ROLES = ['user', 'admin'];

// Fractional ordering of cards inside a column (lecturer challenge)
export const POSITION_STEP = 1024;   // gap between cards after a rebalance / when appending
export const POSITION_EPSILON = 1e-6; // below this gap the column is rebalanced

// due_date is a DATE column (no time). A task is due at the END of that day,
// Israel time. Overdue = due_date < CURRENT_DATE() and status <> 'done'.
export const DUE_TIME_OF_DAY = '23:59:59';
export const DUE_SOON_HOURS = 24;      // "due soon" reminder window

// SQL fragments, so every query computes deadlines the same way
export const SQL_IS_OVERDUE =
    "(t.due_date IS NOT NULL AND t.status <> 'done' AND t.due_date < CURRENT_DATE())";
export const SQL_IS_DUE_SOON =
    `(t.due_date IS NOT NULL AND t.status <> 'done'
      AND TIMESTAMP(t.due_date, '${DUE_TIME_OF_DAY}') BETWEEN NOW() AND NOW() + INTERVAL ${DUE_SOON_HOURS} HOUR)`;
