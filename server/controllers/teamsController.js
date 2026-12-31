// controllers/teamsController.js - /api/teams endpoints
//
// Permissions are checked BEFORE these handlers by the auth middleware
// (requireAuth -> requireTeamMember -> requireTeamManager | requireAdmin),
// which puts the logged-in user on req.user = { id, role }.
// The handlers only validate input, call the model and shape the answer.
import { parseId, validateTeam } from '../validation.js';
import * as Team from '../models/teamModel.js';

// :teamId -> number, or null after answering 400
const readTeamId = (req, res) => {
    const teamId = parseId(req.params.teamId);
    if (teamId === null) {
        res.status(400).json({ errors: ['teamId must be a positive integer'] });
    }
    return teamId;
};

// GET /api/teams - my teams with the counters (open, mine, overdue)
export const listMyTeams = async (req, res) => {
    const teams = await Team.findTeamsForUser(req.user.id);
    res.json(teams);
};

// POST /api/teams - the creator becomes the team's manager
export const createTeam = async (req, res) => {
    const errors = validateTeam(req.body);
    if (errors.length) return res.status(400).json({ errors });

    const teamId = await Team.createTeam(req.user.id, req.body);
    const team = await Team.findTeamById(teamId);
    res.status(201).json({ ...team, my_role: 'manager' });
};

// GET /api/teams/:teamId - team details + members and their roles.
// my_role is null for a system admin who is not a member of the team.
export const getTeam = async (req, res) => {
    const teamId = readTeamId(req, res);
    if (teamId === null) return;

    const team = await Team.findTeamById(teamId);
    if (!team) return res.status(404).json({ error: 'Team not found' });

    const members = await Team.findTeamMembers(teamId);
    const me = members.find((m) => m.user_id === req.user.id);
    res.json({ ...team, my_role: me ? me.role : null, members });
};

// PUT /api/teams/:teamId - team manager or admin
export const updateTeam = async (req, res) => {
    const teamId = readTeamId(req, res);
    if (teamId === null) return;

    const errors = validateTeam(req.body);
    if (errors.length) return res.status(400).json({ errors });

    const found = await Team.updateTeam(teamId, req.body);
    if (!found) return res.status(404).json({ error: 'Team not found' });

    res.json(await Team.findTeamById(teamId));
};

// DELETE /api/teams/:teamId - team manager or admin; 204 without a body
export const deleteTeam = async (req, res) => {
    const teamId = readTeamId(req, res);
    if (teamId === null) return;

    const found = await Team.deleteTeam(teamId);
    if (!found) return res.status(404).json({ error: 'Team not found' });

    res.status(204).end();
};
