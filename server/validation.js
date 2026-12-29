// validation.js - hand-written input checks shared by all controllers.
//
// Every validator receives the request body (or query) and returns an ARRAY
// of error messages. An empty array means the input is valid.
// Controllers use it like this:
//
//     const errors = validateTeam(req.body);
//     if (errors.length) return res.status(400).json({ errors });
//
// Lengths match the columns in database/schema.sql, and the allowed values
// come from constants.js, so the API rejects bad input before MySQL does.
import { TASK_STATUSES, TASK_PRIORITIES, TEAM_ROLES, SYSTEM_ROLES } from './constants.js';

// ---------------------------------------------------------------------
// Field helpers - each one pushes a message into `errors` when it fails
// ---------------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// The body itself must be a JSON object (not missing, an array or a string)
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// Positive whole number - used for ids that arrive in a body or the URL
export const isId = (value) => Number.isInteger(value) && value > 0;

// 'YYYY-MM-DD' that is also a real calendar day (rejects 2026-02-30)
export const isValidDate = (value) => {
    if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

// Text field: must be a string; trimmed length between 1 (when required) and max
const checkText = (errors, value, field, { required = false, max }) => {
    if (value === undefined || value === null) {
        if (required) errors.push(`${field} is required`);
        return;
    }
    if (typeof value !== 'string') {
        errors.push(`${field} must be a string`);
        return;
    }
    const length = value.trim().length;
    if (required && length === 0) errors.push(`${field} is required`);
    else if (max !== undefined && length > max) errors.push(`${field} must be at most ${max} characters`);
};

const checkEmail = (errors, value) => {
    if (value === undefined || value === null || value === '') {
        errors.push('email is required');
    } else if (typeof value !== 'string' || !EMAIL_RE.test(value.trim())) {
        errors.push('email must be a valid email address');
    } else if (value.trim().length > 120) {
        errors.push('email must be at most 120 characters');
    }
};

// Password rule for register and password change: 8-72 characters
// (bcrypt ignores everything after 72 bytes), at least one letter and one digit.
const checkNewPassword = (errors, value, field) => {
    if (typeof value !== 'string' || value.length === 0) {
        errors.push(`${field} is required`);
        return;
    }
    if (value.length < 8 || Buffer.byteLength(value) > 72) {
        errors.push(`${field} must be 8-72 characters long`);
    }
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
        errors.push(`${field} must contain at least one letter and one digit`);
    }
};

const checkOneOf = (errors, value, field, allowed, { required = false } = {}) => {
    if (value === undefined) {
        if (required) errors.push(`${field} is required`);
        return;
    }
    if (!allowed.includes(value)) errors.push(`${field} must be one of: ${allowed.join(', ')}`);
};

const checkBoolean = (errors, value, field, { required = false } = {}) => {
    if (value === undefined) {
        if (required) errors.push(`${field} is required`);
        return;
    }
    if (typeof value !== 'boolean') errors.push(`${field} must be true or false`);
};

// Optional reference to another row: null clears it, otherwise a positive integer
const checkOptionalId = (errors, value, field) => {
    if (value === undefined || value === null) return;
    if (!isId(value)) errors.push(`${field} must be a positive integer or null`);
};

const checkVersion = (errors, value) => {
    if (value === undefined) errors.push('version is required');
    else if (!Number.isInteger(value) || value < 0) errors.push('version must be a non-negative integer');
};

// Runs `rules` only when the body is an object, so every validator
// answers a missing or non-object body with the same message.
const withBody = (rules) => (body) => {
    if (!isObject(body)) return ['Request body must be a JSON object'];
    const errors = [];
    rules(body, errors);
    return errors;
};

// Reports fields the endpoint does not accept, so a typo such as
// "priorty" is not silently ignored.
const checkUnknownFields = (errors, body, allowed) => {
    for (const key of Object.keys(body)) {
        if (!allowed.includes(key)) errors.push(`${key} is not an allowed field`);
    }
};

// ---------------------------------------------------------------------
// URL parameters
// ---------------------------------------------------------------------

// Turns ':teamId' / ':taskId' / ... into a number, or null when it is not a valid id.
// Controllers answer null with 400 { errors: ['teamId must be a positive integer'] }.
export const parseId = (param) => {
    if (typeof param !== 'string' || !/^\d+$/.test(param)) return null;
    const id = Number(param);
    return isId(id) ? id : null;
};

// ---------------------------------------------------------------------
// Auth and users
// ---------------------------------------------------------------------

// POST /api/auth/register
export const validateRegister = withBody((body, errors) => {
    checkText(errors, body.full_name, 'full_name', { required: true, max: 80 });
    checkEmail(errors, body.email);
    checkNewPassword(errors, body.password, 'password');
});

// POST /api/auth/login - only presence; a wrong password is 401, not 400
export const validateLogin = withBody((body, errors) => {
    checkEmail(errors, body.email);
    if (typeof body.password !== 'string' || body.password.length === 0) {
        errors.push('password is required');
    }
});

// PUT /api/users/me
export const validateProfile = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['full_name', 'email_notifications']);
    checkText(errors, body.full_name, 'full_name', { required: true, max: 80 });
    checkBoolean(errors, body.email_notifications, 'email_notifications', { required: true });
});

// PUT /api/users/me/password
export const validatePasswordChange = withBody((body, errors) => {
    if (typeof body.current_password !== 'string' || body.current_password.length === 0) {
        errors.push('current_password is required');
    }
    checkNewPassword(errors, body.new_password, 'new_password');
    if (typeof body.new_password === 'string' && body.new_password === body.current_password) {
        errors.push('new_password must be different from current_password');
    }
});

// ---------------------------------------------------------------------
// Teams and members
// ---------------------------------------------------------------------

// POST /api/teams and PUT /api/teams/:teamId
export const validateTeam = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['name', 'description']);
    checkText(errors, body.name, 'name', { required: true, max: 60 });
    checkText(errors, body.description, 'description', { max: 255 });
});

// POST /api/teams/:teamId/members - role is optional and defaults to 'member'
export const validateAddMember = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['email', 'role']);
    checkEmail(errors, body.email);
    checkOneOf(errors, body.role, 'role', TEAM_ROLES);
});

// PATCH /api/teams/:teamId/members/:userId
export const validateMemberRole = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['role']);
    checkOneOf(errors, body.role, 'role', TEAM_ROLES, { required: true });
});

// ---------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------

const TASK_FIELDS = ['title', 'description', 'status', 'priority', 'assignee_id', 'due_date'];
const DESCRIPTION_MAX = 5000;
const COMMENT_MAX = 2000;

// Checks only the task fields that are present in the body
const checkTaskFields = (errors, body) => {
    if (body.title !== undefined) checkText(errors, body.title, 'title', { required: true, max: 120 });
    checkText(errors, body.description, 'description', { max: DESCRIPTION_MAX });
    checkOneOf(errors, body.status, 'status', TASK_STATUSES);
    checkOneOf(errors, body.priority, 'priority', TASK_PRIORITIES);
    checkOptionalId(errors, body.assignee_id, 'assignee_id');
    if (body.due_date !== undefined && body.due_date !== null && !isValidDate(body.due_date)) {
        errors.push('due_date must be a valid date in the format YYYY-MM-DD or null');
    }
};

// POST /api/teams/:teamId/tasks - only title is required
export const validateTaskCreate = withBody((body, errors) => {
    checkUnknownFields(errors, body, TASK_FIELDS);
    if (body.title === undefined) errors.push('title is required');
    checkTaskFields(errors, body);
});

// PATCH /api/tasks/:taskId - at least one field to change + the version the client knows
export const validateTaskUpdate = withBody((body, errors) => {
    checkUnknownFields(errors, body, [...TASK_FIELDS, 'version']);
    if (!TASK_FIELDS.some((field) => body[field] !== undefined)) {
        errors.push(`at least one of ${TASK_FIELDS.join(', ')} is required`);
    }
    checkTaskFields(errors, body);
    checkVersion(errors, body.version);
});

// PATCH /api/tasks/:taskId/move (lecturer challenge)
// prevId / nextId are the cards above and below the drop point (null at the
// top / bottom or in an empty column). Whether they really belong to the same
// team and column is checked by the model, inside the transaction.
export const validateMove = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['status', 'prevId', 'nextId', 'version']);
    checkOneOf(errors, body.status, 'status', TASK_STATUSES, { required: true });
    checkOptionalId(errors, body.prevId, 'prevId');
    checkOptionalId(errors, body.nextId, 'nextId');
    if (isId(body.prevId) && body.prevId === body.nextId) {
        errors.push('prevId and nextId must be different tasks');
    }
    checkVersion(errors, body.version);
});

// POST /api/tasks/:taskId/comments
export const validateComment = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['body']);
    checkText(errors, body.body, 'body', { required: true, max: COMMENT_MAX });
});

// ---------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------

// PATCH /api/admin/users/:userId - change the system role and/or block a user
export const validateAdminUserUpdate = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['role', 'is_active']);
    if (body.role === undefined && body.is_active === undefined) {
        errors.push('at least one of role, is_active is required');
    }
    checkOneOf(errors, body.role, 'role', SYSTEM_ROLES);
    checkBoolean(errors, body.is_active, 'is_active');
});

// GET /api/admin/users?q=&role= - query values always arrive as strings
export const validateAdminUserQuery = (query = {}) => {
    const errors = [];
    if (query.q !== undefined && (typeof query.q !== 'string' || query.q.length > 120)) {
        errors.push('q must be a string of at most 120 characters');
    }
    checkOneOf(errors, query.role, 'role', SYSTEM_ROLES);
    return errors;
};

// ---------------------------------------------------------------------
// Notifications (personal feature - Roei)
// ---------------------------------------------------------------------

// PATCH /api/notifications/read - either { all: true } or { ids: [1, 2, ...] }
export const validateMarkRead = withBody((body, errors) => {
    checkUnknownFields(errors, body, ['all', 'ids']);
    const hasAll = body.all !== undefined;
    const hasIds = body.ids !== undefined;
    if (hasAll === hasIds) {
        errors.push('send either all: true or a list of ids');
        return;
    }
    if (hasAll && body.all !== true) errors.push('all must be true');
    if (hasIds) {
        if (!Array.isArray(body.ids) || body.ids.length === 0) {
            errors.push('ids must be a non-empty array');
        } else if (body.ids.length > 100) {
            errors.push('ids can hold at most 100 notifications');
        } else if (!body.ids.every(isId)) {
            errors.push('every id in ids must be a positive integer');
        }
    }
});
