import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Users, FileText, Hash } from 'lucide-react';

export default function Dashboard() {
    const [stats, setStats] = useState({ usersCount: 0, postsCount: 0, categoriesCount: 0, topicsCount: 0 });

    useEffect(() => {
        api.get('/admin/stats').then(res => setStats(res.data)).catch(console.error);
    }, []);

    const cards = [
        { label: "Enrolled Users", value: stats.usersCount, icon: Users },
        { label: "Total Posts", value: stats.postsCount, icon: FileText },
        { label: "Topics", value: stats.topicsCount, icon: Hash },
        { label: "Category Groups", value: stats.categoriesCount, icon: Hash },
    ];

    return (
        <div>
            <h1 style={{ marginBottom: '30px' }}>Dashboard Overview</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                {cards.map((card, i) => (
                    <div key={i} className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ padding: '15px', background: 'rgba(147, 51, 234, 0.1)', borderRadius: '10px', color: 'var(--primary)' }}>
                            <card.icon size={30} />
                        </div>
                        <div>
                            <div style={{ fontSize: '0.9em', color: 'var(--text-muted)' }}>{card.label}</div>
                            <div style={{ fontSize: '2em', fontWeight: 'bold' }}>{card.value}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
