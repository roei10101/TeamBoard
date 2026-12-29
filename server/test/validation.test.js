import test from 'node:test';
import assert from 'node:assert/strict';
import {
    parseId, isValidDate,
    validateRegister, validateLogin, validateProfile, validatePasswordChange,
    validateTeam, validateAddMember, validateMemberRole,
    validateTaskCreate, validateTaskUpdate, validateMove, validateComment,
    validateAdminUserUpdate, validateAdminUserQuery, validateMarkRead,
} from '../validation.js';

const NOT_OBJECT = ['Request body must be a JSON object'];

test('every validator rejects a missing or non-object body with one message', () => {
    const validators = [
        validateRegister, validateLogin, validateProfile, validatePasswordChange,
        validateTeam, validateAddMember, validateMemberRole, validateTaskCreate,
        validateTaskUpdate, validateMove, validateComment, validateAdminUserUpdate, validateMarkRead,
    ];
    for (const validate of validators) {
        for (const body of [undefined, null, 'text', [1, 2]]) {
            assert.deepEqual(validate(body), NOT_OBJECT, `${validate.name}(${JSON.stringify(body)})`);
        }
    }
});

test('parseId accepts only positive whole numbers written as digits', () => {
    assert.equal(parseId('1'), 1);
    assert.equal(parseId('42'), 42);
    for (const bad of ['0', '-1', '1.5', '1e3', 'abc', '', ' 7', undefined]) {
        assert.equal(parseId(bad), null, JSON.stringify(bad));
    }
});

test('isValidDate accepts real calendar days only', () => {
    assert.equal(isValidDate('2026-12-31'), true);
    assert.equal(isValidDate('2028-02-29'), true);  // leap year
    for (const bad of ['2026-02-30', '2027-02-29', '2026-13-01', '2026-1-5', '31/12/2026', 20261231, null]) {
        assert.equal(isValidDate(bad), false, JSON.stringify(bad));
    }
});

test('register: the demo user is valid, and every broken field is reported together', () => {
    assert.deepEqual(
        validateRegister({ full_name: 'Roei Duenyas', email: 'roei@teamboard.dev', password: 'Password1!' }),
        [],
    );
    assert.deepEqual(validateRegister({ full_name: '   ', email: 'roei@', password: 'short' }), [
        'full_name is required',
        'email must be a valid email address',
        'password must be 8-72 characters long',
        'password must contain at least one letter and one digit',
    ]);
    assert.deepEqual(validateRegister({ full_name: 'x'.repeat(81), email: 'a@b.co', password: 'abcdefgh1' }), [
        'full_name must be at most 80 characters',
    ]);
});

test('register: password longer than 72 bytes is rejected (bcrypt limit)', () => {
    const errors = validateRegister({ full_name: 'A', email: 'a@b.co', password: `a1${'x'.repeat(71)}` });
    assert.deepEqual(errors, ['password must be 8-72 characters long']);
});

test('login only checks presence', () => {
    assert.deepEqual(validateLogin({ email: 'roei@teamboard.dev', password: 'x' }), []);
    assert.deepEqual(validateLogin({}), ['email is required', 'password is required']);
});

test('profile needs full_name and a boolean email_notifications', () => {
    assert.deepEqual(validateProfile({ full_name: 'Ben Damti', email_notifications: true }), []);
    assert.deepEqual(validateProfile({ full_name: 'Ben', email_notifications: 1, role: 'admin' }), [
        'role is not an allowed field',
        'email_notifications must be true or false',
    ]);
});

test('password change: new password follows the rule and differs from the current one', () => {
    assert.deepEqual(validatePasswordChange({ current_password: 'Password1!', new_password: 'Better2026' }), []);
    assert.deepEqual(validatePasswordChange({ current_password: 'Password1!', new_password: 'Password1!' }), [
        'new_password must be different from current_password',
    ]);
    assert.deepEqual(validatePasswordChange({ new_password: 'onlyletters' }), [
        'current_password is required',
        'new_password must contain at least one letter and one digit',
    ]);
});

test('team: name 1-60, description optional up to 255', () => {
    assert.deepEqual(validateTeam({ name: 'Afeka Web' }), []);
    assert.deepEqual(validateTeam({ name: 'Afeka Web', description: null }), []);
    assert.deepEqual(validateTeam({ name: '', description: 'd'.repeat(256) }), [
        'name is required',
        'description must be at most 255 characters',
    ]);
    assert.deepEqual(validateTeam({ name: 7 }), ['name must be a string']);
});

test('members: role is optional when adding, required when changing', () => {
    assert.deepEqual(validateAddMember({ email: 'ben@teamboard.dev' }), []);
    assert.deepEqual(validateAddMember({ email: 'ben@teamboard.dev', role: 'manager' }), []);
    assert.deepEqual(validateAddMember({ email: 'ben@teamboard.dev', role: 'owner' }), [
        'role must be one of: manager, member',
    ]);
    assert.deepEqual(validateMemberRole({}), ['role is required']);
    assert.deepEqual(validateMemberRole({ role: 'member' }), []);
});

test('task create: only title is required, the rest must match the ENUMs', () => {
    assert.deepEqual(validateTaskCreate({ title: 'Write the README' }), []);
    assert.deepEqual(validateTaskCreate({
        title: 'Deploy', description: 'to the cloud', status: 'in_progress',
        priority: 'urgent', assignee_id: 2, due_date: '2027-01-15',
    }), []);
    assert.deepEqual(validateTaskCreate({ priorty: 'high' }), [
        'priorty is not an allowed field',
        'title is required',
    ]);
    assert.deepEqual(validateTaskCreate({
        title: 'x', status: 'blocked', priority: 'HIGH', assignee_id: '2', due_date: '2027-02-30',
    }), [
        'status must be one of: todo, in_progress, done',
        'priority must be one of: low, medium, high, urgent',
        'assignee_id must be a positive integer or null',
        'due_date must be a valid date in the format YYYY-MM-DD or null',
    ]);
});

test('task update: needs a field to change and the version', () => {
    assert.deepEqual(validateTaskUpdate({ priority: 'high', version: 3 }), []);
    assert.deepEqual(validateTaskUpdate({ assignee_id: null, due_date: null, version: 0 }), []);
    assert.deepEqual(validateTaskUpdate({ version: 3 }), [
        'at least one of title, description, status, priority, assignee_id, due_date is required',
    ]);
    assert.deepEqual(validateTaskUpdate({ title: '  ' }), ['title is required', 'version is required']);
    assert.deepEqual(validateTaskUpdate({ title: 'ok', version: -1 }), ['version must be a non-negative integer']);
});

test('move: the shapes from the challenge test cases are valid', () => {
    // empty column, top, bottom, between two cards
    assert.deepEqual(validateMove({ status: 'done', prevId: null, nextId: null, version: 0 }), []);
    assert.deepEqual(validateMove({ status: 'todo', prevId: null, nextId: 3, version: 2 }), []);
    assert.deepEqual(validateMove({ status: 'todo', prevId: 3, nextId: null, version: 2 }), []);
    assert.deepEqual(validateMove({ status: 'in_progress', prevId: 4, nextId: 5, version: 1 }), []);
    // prevId / nextId may be left out entirely
    assert.deepEqual(validateMove({ status: 'todo', version: 1 }), []);
});

test('move: rejects bad status, ids and version, and the same neighbour twice', () => {
    assert.deepEqual(validateMove({}), ['status is required', 'version is required']);
    assert.deepEqual(validateMove({ status: 'doing', prevId: 0, nextId: 'x', version: '1' }), [
        'status must be one of: todo, in_progress, done',
        'prevId must be a positive integer or null',
        'nextId must be a positive integer or null',
        'version must be a non-negative integer',
    ]);
    assert.deepEqual(validateMove({ status: 'todo', prevId: 4, nextId: 4, version: 1 }), [
        'prevId and nextId must be different tasks',
    ]);
    assert.deepEqual(validateMove({ status: 'todo', version: 1, position: 10 }), [
        'position is not an allowed field',
    ]);
});

test('comment body: 1-2000 characters after trimming', () => {
    assert.deepEqual(validateComment({ body: 'Looks good' }), []);
    assert.deepEqual(validateComment({ body: ' \n ' }), ['body is required']);
    assert.deepEqual(validateComment({ body: 'b'.repeat(2001) }), ['body must be at most 2000 characters']);
});

test('admin: update needs role and/or boolean is_active; query role must exist', () => {
    assert.deepEqual(validateAdminUserUpdate({ is_active: false }), []);
    assert.deepEqual(validateAdminUserUpdate({ role: 'admin', is_active: true }), []);
    assert.deepEqual(validateAdminUserUpdate({}), ['at least one of role, is_active is required']);
    assert.deepEqual(validateAdminUserUpdate({ role: 'manager', is_active: 0 }), [
        'role must be one of: user, admin',
        'is_active must be true or false',
    ]);
    assert.deepEqual(validateAdminUserQuery({}), []);
    assert.deepEqual(validateAdminUserQuery({ q: 'ben', role: 'admin' }), []);
    assert.deepEqual(validateAdminUserQuery({ q: ['a', 'b'], role: 'root' }), [
        'q must be a string of at most 120 characters',
        'role must be one of: user, admin',
    ]);
});

test('mark read: exactly one of all: true or a list of ids', () => {
    assert.deepEqual(validateMarkRead({ all: true }), []);
    assert.deepEqual(validateMarkRead({ ids: [1, 2, 3] }), []);
    assert.deepEqual(validateMarkRead({}), ['send either all: true or a list of ids']);
    assert.deepEqual(validateMarkRead({ all: true, ids: [1] }), ['send either all: true or a list of ids']);
    assert.deepEqual(validateMarkRead({ all: false }), ['all must be true']);
    assert.deepEqual(validateMarkRead({ ids: [] }), ['ids must be a non-empty array']);
    assert.deepEqual(validateMarkRead({ ids: [1, '2'] }), ['every id in ids must be a positive integer']);
});
