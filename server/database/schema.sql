-- =====================================================================
-- TeamBoard - database schema (MySQL 8)
-- Creates the database from scratch. Running it again RESETS all data.
--   MySQL Workbench: open the file and run it (lightning icon)
--   Terminal:        mysql -u root -p < database/schema.sql
-- =====================================================================

DROP DATABASE IF EXISTS teamboard;
CREATE DATABASE teamboard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE teamboard;

-- ---------------------------------------------------------------------
-- users - every account. role is the SYSTEM role (admin manages users).
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    full_name           VARCHAR(80)  NOT NULL,
    email               VARCHAR(120) NOT NULL,
    password_hash       CHAR(60)     NOT NULL,                 -- bcrypt
    role                ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    is_active           TINYINT(1)   NOT NULL DEFAULT 1,       -- 0 = blocked by an admin
    email_notifications TINYINT(1)   NOT NULL DEFAULT 0,       -- personal feature (Roei)
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email)
);

-- ---------------------------------------------------------------------
-- teams
-- ---------------------------------------------------------------------
CREATE TABLE teams (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(60)  NOT NULL,
    description VARCHAR(255) NULL,
    owner_id    INT          NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_teams_owner FOREIGN KEY (owner_id) REFERENCES users (id)
);

-- ---------------------------------------------------------------------
-- team_members - users <-> teams (many-to-many). role is the TEAM role.
-- ---------------------------------------------------------------------
CREATE TABLE team_members (
    team_id   INT NOT NULL,
    user_id   INT NOT NULL,
    role      ENUM('manager', 'member') NOT NULL DEFAULT 'member',
    joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (team_id, user_id),
    CONSTRAINT fk_tm_team FOREIGN KEY (team_id) REFERENCES teams (id) ON DELETE CASCADE,
    CONSTRAINT fk_tm_user FOREIGN KEY (user_id) REFERENCES users (id),
    INDEX idx_tm_user (user_id)
);

-- ---------------------------------------------------------------------
-- tasks - position is a fractional order inside a column (see the
-- lecturer challenge): moving a card updates ONE row.
-- version is used for optimistic locking (409 on a stale update).
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    team_id      INT          NOT NULL,
    title        VARCHAR(120) NOT NULL,
    description  TEXT         NULL,
    status       ENUM('todo', 'in_progress', 'done')      NOT NULL DEFAULT 'todo',
    priority     ENUM('low', 'medium', 'high', 'urgent')  NOT NULL DEFAULT 'medium',
    position     DOUBLE       NOT NULL,
    assignee_id  INT          NULL,
    created_by   INT          NOT NULL,
    due_date     DATE         NULL,
    completed_at DATETIME     NULL,
    version      INT          NOT NULL DEFAULT 0,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tasks_team     FOREIGN KEY (team_id)     REFERENCES teams (id) ON DELETE CASCADE,
    CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_tasks_creator  FOREIGN KEY (created_by)  REFERENCES users (id),
    INDEX idx_tasks_board (team_id, status, position),
    INDEX idx_tasks_assignee (assignee_id)
);

-- ---------------------------------------------------------------------
-- comments
-- ---------------------------------------------------------------------
CREATE TABLE comments (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    task_id    INT      NOT NULL,
    user_id    INT      NOT NULL,
    body       TEXT     NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_comments_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users (id),
    INDEX idx_comments_task (task_id, created_at)
);

-- ---------------------------------------------------------------------
-- activity_log - append-only history written by the SERVER in the same
-- transaction as the change. task_id is SET NULL on delete so the
-- "deleted" row stays in the team history.
-- ---------------------------------------------------------------------
CREATE TABLE activity_log (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id    INT NOT NULL,
    task_id    INT NULL,
    actor_id   INT NOT NULL,
    action     ENUM('created', 'moved', 'reassigned', 'priority_changed',
                    'updated', 'deleted', 'commented') NOT NULL,
    field      VARCHAR(30)  NULL,
    old_value  VARCHAR(255) NULL,
    new_value  VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_log_team  FOREIGN KEY (team_id)  REFERENCES teams (id) ON DELETE CASCADE,
    CONSTRAINT fk_log_task  FOREIGN KEY (task_id)  REFERENCES tasks (id) ON DELETE SET NULL,
    CONSTRAINT fk_log_actor FOREIGN KEY (actor_id) REFERENCES users (id),
    INDEX idx_log_task (task_id, created_at),
    INDEX idx_log_team (team_id, created_at)
);

-- ---------------------------------------------------------------------
-- notifications - personal feature (Roei): in-app + email reminders
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT          NOT NULL,
    task_id    INT          NOT NULL,
    type       ENUM('assigned', 'due_soon', 'overdue') NOT NULL,
    message    VARCHAR(255) NOT NULL,
    is_read    TINYINT(1)   NOT NULL DEFAULT 0,
    email_sent TINYINT(1)   NOT NULL DEFAULT 0,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id, is_read)
);
