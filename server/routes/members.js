// routes/members.js - /api/teams/:teamId/members -> membersController
//
// Guards each route needs (spec, section 4) - all of them are for the
// team manager or a system admin:
//   POST   /            requireAuth, requireTeamMember, requireTeamManager (or requireAdmin)
//   PATCH  /:userId     requireAuth, requireTeamMember, requireTeamManager (or requireAdmin)
//   DELETE /:userId     requireAuth, requireTeamMember, requireTeamManager (or requireAdmin)
//
// mergeParams lets the handlers read :teamId from the path this router is
// mounted on. Like the teams router, it is mounted in app.js together with
// the auth middleware, never without it:
//   app.use('/api/teams/:teamId/members', ...guards, membersRouter);
import { Router } from 'express';
import { addMember, changeMemberRole, removeMember } from '../controllers/membersController.js';

const router = Router({ mergeParams: true });

router.post('/', addMember);
router.patch('/:userId', changeMemberRole);
router.delete('/:userId', removeMember);

export default router;
