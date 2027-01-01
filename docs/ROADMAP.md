# TeamBoard roadmap

Working plan derived from the approved specification ([specification.pdf](specification.pdf), milestone 1 passed on 20/12/2026).
Owners follow the spec: **Roei** owns the deadline-notifications feature, **Ben** owns the team-statistics feature, and the core is split between us.
Tick a box in the same commit that finishes the item.

## Session 10 - server working against MySQL + full Postman collection

### Core server
- [ ] Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` (bcrypt hashing + JWT) - **Ben**
- [ ] Middleware: `requireAuth`, `requireTeamMember`, `requireTeamManager`, `requireAdmin` - **Ben**
- [x] `validation.js`: shared validators returning `{ errors: [...] }` with status 400 - **Roei**
- [ ] Teams: `GET/POST /api/teams`, `GET/PUT/DELETE /api/teams/:teamId` - **Roei**
  - model, controller, router, unit tests and Postman requests are in; the router is mounted in `app.js` together with the auth middleware
- [ ] Members: `POST/PATCH/DELETE /api/teams/:teamId/members[/:userId]`, "last manager" rule (409) - **Roei**
  - model (with a `FOR UPDATE` lock for the last-manager check), controller, router, unit tests and Postman requests are in; mounted in `app.js` with the auth middleware, like Teams
- [ ] Tasks: `GET/POST /api/teams/:teamId/tasks` (search `q`, filters `mine`, `urgent`, `is_overdue`) - **Ben**
- [ ] Tasks: `GET/PATCH/DELETE /api/tasks/:taskId` with `version` check (409) - **Ben**
- [ ] Challenge: `PATCH /api/tasks/:taskId/move` - fractional position, rebalance, optimistic locking - **Roei**
- [ ] Challenge: activity log diff on every tracked change + `GET /api/tasks/:taskId/activity` - **Ben**
- [ ] Comments: `POST /api/tasks/:taskId/comments`, `DELETE /api/comments/:commentId` - **Roei**
- [ ] Users: `PUT /api/users/me`, `PUT /api/users/me/password` - **Ben**
- [ ] Admin: `GET /api/admin/users`, `PATCH /api/admin/users/:userId` - **Roei**

### Tests
- [ ] Postman requests + tests for every endpoint - **both**
- [ ] The 9 challenge test cases from the spec (section 5) as automated tests - **both**

## Personal features
- [ ] Roei - notifications: `GET /api/notifications`, `PATCH /api/notifications/read`, reminder job (due soon / overdue, no duplicates), Nodemailer email, `NotificationBell` + profile toggle
- [ ] Ben - statistics: `GET /api/teams/:teamId/stats?weeks=`, weekly completed counts, cycle time (started in `services/cycleTime.js`), member load, stats screen with charts

## Client
- [ ] AuthContext, ProtectedRoute, RoleRoute; login and register screens - **Ben**
- [ ] Teams screen + team settings screen - **Roei**
- [ ] Board with drag and drop (dnd-kit), optimistic update, reload on 409 - **Roei**
- [ ] Task details (activity log + comments) and task form - **Ben**
- [ ] Profile and admin screens - **Roei**

## Later milestones
- [ ] Session 12: deploy to the cloud
- [ ] Session 13: presentation and defense
