// models/memberModel.js - SQL for the members of a team and their TEAM role.
// Only models talk to MySQL. Every value goes through a ? placeholder.
import { pool, withTransaction } from '../db.js';

// ---------------------------------------------------------------------
// The "last manager" rule (pure - unit tested in test/memberModel.test.js)
// ---------------------------------------------------------------------

// Decides what a role change or a removal does to a team, given ALL its
// members ([{ user_id, role }]). nextRole is the new team role, or null
// when the member is removed. Returns one of:
//   'not_found'    - userId is not a member of this team          -> 404
//   'last_manager' - the team would be left without any manager   -> 409
//   'unchanged'    - the member already has nextRole (nothing to write)
//   'ok'           - the change is allowed
export const planMemberChange = (members, userId, nextRole) => {
    const member = members.find((m) => m.user_id === userId);
    if (!member) return 'not_found';
    if (member.role === nextRole) return 'unchanged';

    const managers = members.filter((m) => m.role === 'manager').length;
    if (member.role === 'manager' && managers === 1) return 'last_manager';
    return 'ok';
};

// ---------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------

// The columns the client shows for one member - the same shape as
// teamModel.findTeamMembers, so the settings screen can reuse one type.
const MEMBER_COLUMNS = 'u.id AS user_id, u.full_name, u.email, m.role, m.joined_at';

// One member of one team, or null
export const findMember = async (teamId, userId, conn = pool) => {
    const [rows] = await conn.query(
        `SELECT ${MEMBER_COLUMNS}
         FROM team_members m
         JOIN users u ON u.id = m.user_id
         WHERE m.team_id = ? AND m.user_id = ?`,
        [teamId, userId]
    );
    return rows[0] ?? null;
};

// POST /api/teams/:teamId/members - members are added by email.
// Returns null when no user has this email. A blocked user (is_active = 0)
// is still found: the admin may unblock them later, and the 404 would
// otherwise tell a team manager who is blocked in the system.
export const findUserIdByEmail = async (email) => {
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email.trim()]);
    return rows[0]?.id ?? null;
};

// Adds a user to a team. A user who is already a member breaks the
// PRIMARY KEY (team_id, user_id), so MySQL throws ER_DUP_ENTRY and the
// controller answers 400 - the same way a duplicate email is handled.
export const addMember = async (teamId, userId, role = 'member') => {
    await pool.query(
        'INSERT INTO team_members (team_id, user_id, role) VALUES (?, ?, ?)',
        [teamId, userId, role]
    );
    return findMember(teamId, userId);
};

// Reads every member row of the team with FOR UPDATE, so two managers who
// demote or remove each other at the same moment are handled one after the
// other: the second one sees the first change and gets 'last_manager'.
const lockMembers = async (conn, teamId) => {
    const [rows] = await conn.query(
        'SELECT user_id, role FROM team_members WHERE team_id = ? FOR UPDATE',
        [teamId]
    );
    return rows;
};

// PATCH /api/teams/:teamId/members/:userId
// Returns { result, member } where result comes from planMemberChange and
// member is the updated row (only for 'ok' and 'unchanged').
export const changeMemberRole = async (teamId, userId, role) =>
    withTransaction(async (conn) => {
        const result = planMemberChange(await lockMembers(conn, teamId), userId, role);
        if (result === 'ok') {
            await conn.query(
                'UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?',
                [role, teamId, userId]
            );
        }
        if (result !== 'ok' && result !== 'unchanged') return { result };
        return { result, member: await findMember(teamId, userId, conn) };
    });

// DELETE /api/teams/:teamId/members/:userId - returns the planMemberChange result.
// Tasks stay in the team; the removed user simply stops seeing the board.
export const removeMember = async (teamId, userId) =>
    withTransaction(async (conn) => {
        const result = planMemberChange(await lockMembers(conn, teamId), userId, null);
        if (result === 'ok') {
            await conn.query(
                'DELETE FROM team_members WHERE team_id = ? AND user_id = ?',
                [teamId, userId]
            );
        }
        return result;
    });
