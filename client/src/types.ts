// Shared types - mirror the tables in server/database/schema.sql

export type SystemRole = 'user' | 'admin';
export type TeamRole = 'manager' | 'member';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface User {
    id: number;
    full_name: string;
    email: string;
    role: SystemRole;
}

export interface Team {
    id: number;
    name: string;
    description: string | null;
    my_role: TeamRole;
}

export interface Task {
    id: number;
    team_id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    position: number;
    assignee_id: number | null;
    due_date: string | null; // 'YYYY-MM-DD'
    is_overdue: boolean;
    version: number;
}

export interface HealthResponse {
    status: 'ok' | 'degraded';
    database: 'connected' | 'unavailable';
    time: string;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: 'לביצוע',
    in_progress: 'בתהליך',
    done: 'בוצע',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
    low: 'נמוכה',
    medium: 'בינונית',
    high: 'גבוהה',
    urgent: 'דחוף',
};
