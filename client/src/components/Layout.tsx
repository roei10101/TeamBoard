import { NavLink, Outlet } from 'react-router-dom';
import ServerStatus from './ServerStatus';

// Shared frame for every signed-in screen: top navigation bar + page content.
export default function Layout() {
    return (
        <>
            <header className="navbar">
                <NavLink to="/teams" className="logo">TeamBoard</NavLink>
                <nav>
                    <NavLink to="/teams">הצוותים שלי</NavLink>
                    <NavLink to="/profile">הפרופיל שלי</NavLink>
                    <NavLink to="/admin">ניהול מערכת</NavLink>
                </nav>
            </header>
            <main className="container">
                <Outlet />
            </main>
            <footer className="footer">
                <ServerStatus />
            </footer>
        </>
    );
}
