-- =====================================================================
-- TeamBoard - demo data. Run AFTER schema.sql:
--   mysql -u root -p < database/seed.sql
-- Every demo user's password is:  Password1!
-- Dates are relative to today, so overdue tasks and the weekly
-- statistics always look realistic.
-- =====================================================================
USE teamboard;

INSERT INTO users (id, full_name, email, password_hash, role, email_notifications) VALUES
    (1, 'מנהל מערכת', 'admin@teamboard.dev', '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'admin', 0),
    (2, 'רועי דואניס', 'roei@teamboard.dev',  '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'user',  1),
    (3, 'בן דמתי',     'ben@teamboard.dev',   '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'user',  0),
    (4, 'דנה כהן',     'dana@teamboard.dev',  '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'user',  1),
    (5, 'יואב לוי',    'yoav@teamboard.dev',  '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'user',  0),
    (6, 'נועה ברק',    'noa@teamboard.dev',   '$2b$10$trsxqGmF3OXyAhS3KHu8OOiCCSsAjzo.wrFxhQGprMC4xhoHhowqm', 'user',  0);

INSERT INTO teams (id, name, description, owner_id) VALUES
    (1, 'צוות ווב',    'פרויקט הגמר בקורס פיתוח בפלטפורמות Web', 2),
    (2, 'סדנת UX',     'מחקר משתמשים ועיצוב מסכים',              4);

-- Roei manages "צוות ווב" and is a member of "סדנת UX" (two team roles for one user)
INSERT INTO team_members (team_id, user_id, role) VALUES
    (1, 2, 'manager'), (1, 3, 'member'), (1, 4, 'member'), (1, 5, 'member'),
    (2, 4, 'manager'), (2, 2, 'member'), (2, 6, 'member');

-- Positions are multiples of 1024 inside each column
INSERT INTO tasks (id, team_id, title, description, status, priority, position, assignee_id, created_by, due_date, completed_at, created_at) VALUES
    (1,  1, 'עיצוב מסך כניסה',        'טופס אימייל וסיסמה עם הודעות שגיאה',            'todo',        'urgent', 1024, 4, 2, DATE_ADD(CURDATE(), INTERVAL 3 DAY),  NULL, NOW() - INTERVAL 10 DAY),
    (2,  1, 'ממשק משתמשים בשרת',      'נקודות קצה להרשמה וכניסה',                      'todo',        'medium', 2048, 5, 2, DATE_ADD(CURDATE(), INTERVAL 6 DAY),  NULL, NOW() - INTERVAL 9 DAY),
    (3,  1, 'חיבור לבסיס הנתונים',     'pool של mysql2 ומשתני סביבה',                   'in_progress', 'high',   1024, 3, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY),  NULL, NOW() - INTERVAL 12 DAY),
    (4,  1, 'הגנה על נתיבים',          'middleware לבדיקת JWT וחברות בצוות',             'in_progress', 'urgent', 2048, 2, 3, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  NULL, NOW() - INTERVAL 14 DAY),
    (5,  1, 'הקמת הפרויקט',            'תיקיות client ו-server',                         'done',        'low',    1024, 2, 2, DATE_SUB(CURDATE(), INTERVAL 20 DAY), NOW() - INTERVAL 21 DAY, NOW() - INTERVAL 30 DAY),
    (6,  1, 'תרשים ישויות',            'ERD ופירוט טבלאות',                             'done',        'medium', 2048, 3, 2, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 25 DAY),
    (7,  1, 'סקיצות מסכים',            'סקיצה לכל אחד מ-11 המסכים',                      'done',        'medium', 3072, 4, 3, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  NOW() - INTERVAL 8 DAY,  NOW() - INTERVAL 20 DAY),
    (8,  1, 'מסמך אפיון',              'אבן דרך 1',                                     'done',        'high',   4096, 2, 2, CURDATE(),                           NOW() - INTERVAL 1 DAY,  NOW() - INTERVAL 18 DAY),
    (9,  2, 'ראיונות משתמשים',         'חמישה ראיונות עם סטודנטים',                     'todo',        'medium', 1024, 6, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  NULL, NOW() - INTERVAL 7 DAY),
    (10, 2, 'פרסונות',                 NULL,                                            'in_progress', 'low',    1024, 2, 4, NULL,                                NULL, NOW() - INTERVAL 5 DAY);

INSERT INTO comments (task_id, user_id, body, created_at) VALUES
    (4, 5, 'אל תשכחו את הנתיב של המחיקה', NOW() - INTERVAL 3 DAY),
    (4, 2, 'מוסיף אותו היום',            NOW() - INTERVAL 2 DAY),
    (3, 2, 'יש קובץ .env.example בריפו', NOW() - INTERVAL 1 DAY);

-- History for task 4 and moves to "done" (used by the cycle-time statistics)
INSERT INTO activity_log (team_id, task_id, actor_id, action, field, old_value, new_value, created_at) VALUES
    (1, 4, 3, 'created',          NULL,          NULL,          NULL,          NOW() - INTERVAL 14 DAY),
    (1, 4, 3, 'reassigned',       'assignee_id', NULL,          '2',           NOW() - INTERVAL 14 DAY),
    (1, 4, 5, 'priority_changed', 'priority',    'high',        'urgent',      NOW() - INTERVAL 6 DAY),
    (1, 4, 2, 'moved',            'status',      'todo',        'in_progress', NOW() - INTERVAL 4 DAY),
    (1, 5, 2, 'moved',            'status',      'todo',        'in_progress', NOW() - INTERVAL 25 DAY),
    (1, 5, 2, 'moved',            'status',      'in_progress', 'done',        NOW() - INTERVAL 21 DAY),
    (1, 6, 3, 'moved',            'status',      'todo',        'in_progress', NOW() - INTERVAL 18 DAY),
    (1, 6, 3, 'moved',            'status',      'in_progress', 'done',        NOW() - INTERVAL 15 DAY),
    (1, 7, 4, 'moved',            'status',      'todo',        'in_progress', NOW() - INTERVAL 12 DAY),
    (1, 7, 4, 'moved',            'status',      'in_progress', 'done',        NOW() - INTERVAL 8 DAY),
    (1, 8, 2, 'moved',            'status',      'todo',        'in_progress', NOW() - INTERVAL 5 DAY),
    (1, 8, 2, 'moved',            'status',      'in_progress', 'done',        NOW() - INTERVAL 1 DAY);

INSERT INTO notifications (user_id, task_id, type, message, is_read) VALUES
    (2, 4, 'overdue',  'המשימה "הגנה על נתיבים" באיחור',          0),
    (3, 3, 'due_soon', 'המשימה "חיבור לבסיס הנתונים" צריכה להסתיים מחר', 0),
    (2, 4, 'assigned', 'בן שייך אליך את המשימה "הגנה על נתיבים"',  1);
