import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TeamsPage from './pages/TeamsPage';
import BoardPage from './pages/BoardPage';
import TaskDetailsPage from './pages/TaskDetailsPage';
import TaskFormPage from './pages/TaskFormPage';
import TeamSettingsPage from './pages/TeamSettingsPage';
import TeamStatsPage from './pages/TeamStatsPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import NotFoundPage from './pages/NotFoundPage';

// The 11 screens from the specification (section 2).
// Route protection (ProtectedRoute / RoleRoute) is added together with authentication.
export default function App() {
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/teams" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route element={<Layout />}>
                <Route path="/teams" element={<TeamsPage />} />
                <Route path="/teams/:teamId/board" element={<BoardPage />} />
                <Route path="/teams/:teamId/tasks/new" element={<TaskFormPage />} />
                <Route path="/teams/:teamId/settings" element={<TeamSettingsPage />} />
                <Route path="/teams/:teamId/stats" element={<TeamStatsPage />} />
                <Route path="/tasks/:taskId" element={<TaskDetailsPage />} />
                <Route path="/tasks/:taskId/edit" element={<TaskFormPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Route>
        </Routes>
    );
}
