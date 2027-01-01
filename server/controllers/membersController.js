// controllers/membersController.js - /api/teams/:teamId/members endpoints
//
// Only a team manager (or a system admin) gets here: the auth middleware
// (requireAuth -> requireTeamMember -> requireTeamManager | requireAdmin)
// runs BEFORE these handlers and answers 401/403 and 404 for a team that
// does not exist. The handlers validate input, call the model and map its
// result to a status code.
import { parseId, validateAddMember, validateMemberRole } from '../validation.js';
import * as Member from '../models/memberModel.js';

const LAST_MANAGER = 'A team must keep at least one manager';

// Reads :teamId and :userId. Returns null after answering 400 when one of
// them is not a positive integer, so every handler starts the same way.
const readIds = (req, res) => {
    const errors = [];
    const teamId = parseId(req.params.teamId);
    if (teamId === null) errors.push('teamId must be a positive integer');

    let userId;
    if (req.params.userId !== undefined) {
        userId = parseId(req.params.userId);
        if (userId === null) errors.push('userId must be a positive integer');
    }

    if (errors.length) {
        res.status(400).json({ errors });
        return null;
    }
    return { teamId, userId };
};

// POST /api/teams/:teamId/members - { email, role? } -> 201 with the new member
export const addMember = async (req, res) => {
    const ids = readIds(req, res);
    if (!ids) return;

    const errors = validateAddMember(req.body);
    if (errors.length) return res.status(400).json({ errors });

    const userId = await Member.findUserIdByEmail(req.body.email);
    if (userId === null) return res.status(404).json({ error: 'No user is registered with this email' });

    try {
        const member = await Member.addMember(ids.teamId, userId, req.body.role);
        res.status(201).json(member);
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ errors: ['This user is already a member of the team'] });
        }
        throw err;
    }
};

// PATCH /api/teams/:teamId/members/:userId - { role } -> 200 with the member
export const changeMemberRole = async (req, res) => {
    const ids = readIds(req, res);
    if (!ids) return;

    const errors = validateMemberRole(req.body);
    if (errors.length) return res.status(400).json({ errors });

    const { result, member } = await Member.changeMemberRole(ids.teamId, ids.userId, req.body.role);
    if (result === 'not_found') return res.status(404).json({ error: 'Member not found in this team' });
    if (result === 'last_manager') return res.status(409).json({ error: LAST_MANAGER });

    res.json(member);
};

// DELETE /api/teams/:teamId/members/:userId - 204 without a body
export const removeMember = async (req, res) => {
    const ids = readIds(req, res);
    if (!ids) return;

    const result = await Member.removeMember(ids.teamId, ids.userId);
    if (result === 'not_found') return res.status(404).json({ error: 'Member not found in this team' });
    if (result === 'last_manager') return res.status(409).json({ error: LAST_MANAGER });

    res.status(204).end();
};
