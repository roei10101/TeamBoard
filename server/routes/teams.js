// routes/teams.js - /api/teams -> teamsController
//
// Guards each route needs (spec, section 4):
//   GET    /             requireAuth
//   POST   /             requireAuth
//   GET    /:teamId      requireAuth, requireTeamMember
//   PUT    /:teamId      requireAuth, requireTeamManager (or requireAdmin)
//   DELETE /:teamId      requireAuth, requireTeamManager (or requireAdmin)
//
// The handlers read req.user, which requireAuth sets. This router is
// mounted in app.js together with the auth middleware, never without it.
import { Router } from 'express';
import { listMyTeams, createTeam, getTeam, updateTeam, deleteTeam } from '../controllers/teamsController.js';

const router = Router();

router.get('/', listMyTeams);
router.post('/', createTeam);
router.get('/:teamId', getTeam);
router.put('/:teamId', updateTeam);
router.delete('/:teamId', deleteTeam);

export default router;
