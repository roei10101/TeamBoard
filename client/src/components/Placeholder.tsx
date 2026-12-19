// Temporary page body used until each screen is implemented.
// Shows the screen name and the route parameters it received.
import { useParams } from 'react-router-dom';

interface PlaceholderProps {
    title: string;
    description: string;
}

export default function Placeholder({ title, description }: PlaceholderProps) {
    const params = useParams();
    const entries = Object.entries(params);

    return (
        <section className="card">
            <h1>{title}</h1>
            <p className="muted">{description}</p>
            {entries.length > 0 && (
                <ul className="params">
                    {entries.map(([key, value]) => (
                        <li key={key}>
                            <code>{key}</code>: {value}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
