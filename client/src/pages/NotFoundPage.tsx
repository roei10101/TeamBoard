import { Link } from 'react-router-dom';

export default function NotFoundPage() {
    return (
        <section className="card center">
            <h1 className="big">404</h1>
            <p>העמוד שחיפשת לא נמצא.</p>
            <Link to="/teams" className="btn">חזרה לצוותים שלי</Link>
        </section>
    );
}
