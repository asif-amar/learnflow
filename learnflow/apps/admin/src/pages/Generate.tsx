import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Sparkles, RefreshCw, CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface Topic {
    id: string;
    name: string;
    category: string;
}

interface Job {
    id: string;
    topic: string;
    post_type: string;
    status: string;
    post_id?: string;
    error?: string;
    created_at: string;
}

export default function Generate() {
    const [topics, setTopics] = useState<Topic[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [generating, setGenerating] = useState(false);

    const [formData, setFormData] = useState({
        topic_id: '',
        post_type: 'TEXT_SLIDES',
        style: 'fun',
        difficulty: 'beginner',
        slide_count: 3,
        instructions: ''
    });

    useEffect(() => {
        fetchTopics();
        fetchJobs();
    }, []);

    const fetchTopics = async () => {
        try {
            const res = await api.get('/topics/');
            const all = res.data.flatMap((g: any) => g.topics);
            setTopics(all);
            if (all.length > 0 && !formData.topic_id) {
                setFormData(prev => ({ ...prev, topic_id: all[0].id }));
            }
        } catch (err) {
            console.error('Failed to fetch topics', err);
        }
    };

    const fetchJobs = async () => {
        try {
            const res = await api.get('/admin/generate/');
            setJobs(res.data.jobs || []);
        } catch (err) {
            console.error('Failed to fetch jobs', err);
        }
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setGenerating(true);
        try {
            const res = await api.post('/admin/generate/', formData);
            setFormData(prev => ({ ...prev, instructions: '' }));
            await fetchJobs();
            if (res.data.error) {
                alert(`Generation failed: ${res.data.error}`);
            }
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Generation failed');
            console.error(err);
        } finally {
            setGenerating(false);
        }
    };

    const getStatusIcon = (status: string) => {
        if (status === 'COMPLETED') return <CheckCircle size={18} color="#4ade80" />;
        if (status === 'FAILED') return <XCircle size={18} color="#f87171" />;
        return null;
    };

    const getStatusColor = (status: string) => {
        if (status === 'COMPLETED') return '#4ade80';
        if (status === 'FAILED') return '#f87171';
        return '#888';
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>🤖 AI Content Generator</h1>
                <button className="btn" onClick={fetchJobs} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <RefreshCw size={16} /> Refresh
                </button>
            </div>

            {/* Generation Form */}
            <div className="card" style={{ marginBottom: '24px' }}>
                <h2 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={20} /> Generate New Content
                </h2>
                <form onSubmit={handleGenerate}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>Topic</label>
                            <select
                                className="input"
                                value={formData.topic_id}
                                onChange={e => setFormData({ ...formData, topic_id: e.target.value })}
                                required
                            >
                                {topics.map(t => (
                                    <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>Post Type</label>
                            <select
                                className="input"
                                value={formData.post_type}
                                onChange={e => setFormData({ ...formData, post_type: e.target.value })}
                            >
                                <option value="TEXT_SLIDES">Text Slides</option>
                                <option value="IMAGE_CAROUSEL">Image Carousel</option>
                                <option value="VIDEO">Video Script</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>Style</label>
                            <select
                                className="input"
                                value={formData.style}
                                onChange={e => setFormData({ ...formData, style: e.target.value })}
                            >
                                <option value="fun">🎉 Fun & Engaging</option>
                                <option value="professional">💼 Professional</option>
                                <option value="storytelling">📖 Storytelling</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>Difficulty</label>
                            <select
                                className="input"
                                value={formData.difficulty}
                                onChange={e => setFormData({ ...formData, difficulty: e.target.value })}
                            >
                                <option value="beginner">🌱 Beginner</option>
                                <option value="intermediate">🌿 Intermediate</option>
                                <option value="advanced">🌳 Advanced</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>Slide Count</label>
                            <input
                                type="number"
                                className="input"
                                min={1}
                                max={5}
                                value={formData.slide_count}
                                onChange={e => setFormData({ ...formData, slide_count: Math.min(5, Math.max(1, parseInt(e.target.value) || 3)) })}
                            />
                        </div>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' }}>
                            Additional Instructions (optional)
                        </label>
                        <textarea
                            className="input"
                            rows={2}
                            maxLength={100}
                            value={formData.instructions}
                            onChange={e => setFormData({ ...formData, instructions: e.target.value })}
                            placeholder="E.g., Focus on sleep cycles, short sentences, calm colors..."
                        />
                        <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#666', marginTop: '4px' }}>
                            {formData.instructions.length}/100
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={generating}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
                    >
                        {generating ? (
                            <>
                                <Loader2 size={18} className="spin" /> Generating...
                            </>
                        ) : (
                            <>
                                <Sparkles size={18} /> Generate Content
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Jobs List */}
            <div className="card">
                <h2 style={{ marginBottom: '16px' }}>Recent Generation Jobs</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Status</th>
                            <th>Topic</th>
                            <th>Type</th>
                            <th>Created</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        {jobs.length === 0 ? (
                            <tr>
                                <td colSpan={5} style={{ textAlign: 'center', color: '#888', padding: '24px' }}>
                                    No generation jobs yet. Create your first one above! ☝️
                                </td>
                            </tr>
                        ) : (
                            jobs.map(job => (
                                <tr key={job.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            {getStatusIcon(job.status)}
                                            <span style={{ color: getStatusColor(job.status), fontWeight: 500 }}>
                                                {job.status}
                                            </span>
                                        </div>
                                    </td>
                                    <td>{job.topic}</td>
                                    <td>
                                        <span style={{ fontSize: '0.8rem', padding: '2px 8px', background: '#333', borderRadius: '4px' }}>
                                            {job.post_type}
                                        </span>
                                    </td>
                                    <td style={{ fontSize: '0.85rem', color: '#888' }}>
                                        {new Date(job.created_at).toLocaleString()}
                                    </td>
                                    <td>
                                        {job.status === 'COMPLETED' && job.post_id && (
                                            <a href="/posts" style={{ color: '#60a5fa', textDecoration: 'none' }}>
                                                View Post →
                                            </a>
                                        )}
                                        {job.status === 'FAILED' && job.error && (
                                            <span style={{ color: '#f87171', fontSize: '0.85rem' }}>{job.error}</span>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <style>{`
                .spin {
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
