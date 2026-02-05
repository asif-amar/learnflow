import { useEffect, useState } from 'react';
import api from '../lib/api';

export default function Categories() {
    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = () => {
        api.get('/topics/').then(res => {
            const all = res.data.flatMap((g: any) => g.topics);
            setCategories(all);
        });
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Categories & Topics</h1>
                {/* Add Create Button if needed */}
            </div>

            <div className="card">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Slug</th>
                            <th>Category Group</th>
                            <th>Icon</th>
                            <th>Created At</th>
                        </tr>
                    </thead>
                    <tbody>
                        {categories.map((topic: any) => (
                            <tr key={topic.id}>
                                <td>{topic.name}</td>
                                <td>{topic.slug}</td>
                                <td>
                                    <span style={{ background: '#333', padding: '2px 8px', borderRadius: '12px', fontSize: '0.85em' }}>
                                        {topic.category}
                                    </span>
                                </td>
                                <td><span style={{ fontSize: '1.5em' }}>{topic.icon}</span></td>
                                <td>{new Date(topic.createdAt).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
