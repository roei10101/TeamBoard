// models/teamModel.js - SQL for teams and their member list.
// Only models talk to MySQL. Every value goes through a ? placeholder.
import { pool, withTransaction } from '../db.js';
import { SQL_IS_OVERDUE } from '../constants.js';

// ---------------------------------------------------------------------
// Row helpers (pure - unit tested in test/teamModel.test.js)
// ---------------------------------------------------------------------

// name is required and trimmed; an empty or missing description is stored as NULL.
// Run AFTER validateTeam, so both fields are already strings (or missing).
export const normalizeTeamInput = ({ name, description }) => {
    const text = typeof description === 'string' ? description.trim() : '';
    return { name: name.trim(), description: text === '' ? null : text };
};

// A row of findTeamsForUser -> the card on the "My teams" screen.
// SUM() over no rows is NULL and COUNT/SUM can come back as strings,
// so every counter is turned into a plain number (0 when missing).
export const toTeamSummary = (row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    owner_id: row.owner_id,
    created_at: row.created_at,
    my_role: row.my_role,
    member_count: Number(row.member_count ?? 0),
    open_tasks: Number(row.open_tasks ?? 0),
    my_tasks: Number(row.my_tasks ?? 0),
    overdue_tasks: Number(row.overdue_tasks ?? 0),
});

// ---------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------

// GET /api/teams - the teams of one user with the counters from the spec
// (open, mine, overdue). Tasks are LEFT JOINed so a team with no tasks
// still appears; member_count is a sub-query so the task join does not
// multiply it. The tasks alias is `t` because SQL_IS_OVERDUE uses it.
export const findTeamsForUser = async (userId) => {
    const [rows] = await pool.query(
        `SELECT te.id, te.name, te.description, te.owner_id, te.created_at,
                m.role AS my_role,
                (SELECT COUNT(*) FROM team_members x WHERE x.team_id = te.id) AS member_count,
                SUM(t.status <> 'done')                       AS open_tasks,
                SUM(t.status <> 'done' AND t.assignee_id = ?) AS my_tasks,
                SUM(${SQL_IS_OVERDUE})                        AS overdue_tasks
         FROM team_members m
         JOIN teams te ON te.id = m.team_id
         LEFT JOIN tasks t ON t.team_id = te.id
         WHERE m.user_id = ?
         GROUP BY te.id, m.role
         ORDER BY te.name`,
        [userId, userId]
    );
    return rows.map(toTeamSummary);
};

// One team row, or null when it does not exist
export const findTeamById = async (teamId) => {
    const [rows] = await pool.query(
        'SELECT id, name, description, owner_id, created_at FROM teams WHERE id = ?',
        [teamId]
    );
    return rows[0] ?? null;
};

// Members with their TEAM role - managers first, then by name.
// Names live only in users (3NF), so they are joined, not copied.
export const findTeamMembers = async (teamId) => {
    const [rows] = await pool.query(
        `SELECT u.id AS user_id, u.full_name, u.email, m.role, m.joined_at
         FROM team_members m
         JOIN users u ON u.id = m.user_id
         WHERE m.team_id = ?
         ORDER BY m.role = 'manager' DESC, u.full_name`,
        [teamId]
    );
    return rows;
};

// POST /api/teams - the team and its first member (the creator, as manager)
// are written in one transaction, so a team never exists without a manager.
export const createTeam = async (ownerId, input) => {
    const { name, description } = normalizeTeamInput(input);
    return withTransaction(async (conn) => {
        const [result] = await conn.query(
            'INSERT INTO teams (name, description, owner_id) VALUES (?, ?, ?)',
            [name, description, ownerId]
        );
        await conn.query(
            "INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, 'manager')",
            [result.insertId, ownerId]
        );
        return result.insertId;
    });
};

// PUT /api/teams/:teamId - returns false when the team does not exist
export const updateTeam = async (teamId, input) => {
    const { name, description } = normalizeTeamInput(input);
    const [result] = await pool.query(
        'UPDATE teams SET name = ?, description = ? WHERE id = ?',
        [name, description, teamId]
    );
    return result.affectedRows > 0;
};

// DELETE /api/teams/:teamId - members, tasks, activity_log rows (and through
// tasks: comments and notifications) are removed by ON DELETE CASCADE.
export const deleteTeam = async (teamId) => {
    const [result] = await pool.query('DELETE FROM teams WHERE id = ?', [teamId]);
    return result.affectedRows > 0;
};
