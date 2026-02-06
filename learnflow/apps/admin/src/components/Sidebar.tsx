import { LayoutDashboard, Users, FileText, Hash, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export default function Sidebar() {
    const links = [
        { to: "/", icon: LayoutDashboard, label: "Dashboard" },
        { to: "/generate", icon: Sparkles, label: "AI Generate" },
        { to: "/users", icon: Users, label: "Users" },
        { to: "/posts", icon: FileText, label: "Posts" },
        { to: "/categories", icon: Hash, label: "Categories" },
    ];

    return (
        <aside style={{ width: '250px', borderRight: '1px solid var(--border)', padding: '20px', height: '100vh', position: 'fixed', top: 0, left: 0, background: 'var(--bg-dark)' }}>
            <div style={{ marginBottom: '40px', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span>EduTok</span>
                <span style={{ fontSize: '0.8rem', background: 'var(--bg-card)', padding: '2px 6px', borderRadius: '4px' }}>Admin</span>
            </div>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {links.map(link => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        className={({ isActive }) => isActive ? "btn btn-primary" : "btn"}
                        style={{ justifyContent: 'flex-start', border: 'none', width: '100%' }}
                    >
                        <link.icon size={20} />
                        {link.label}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}
