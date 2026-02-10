import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Sparkles, RefreshCw, CheckCircle, XCircle, Loader2, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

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
    style: string;
    difficulty: string;
    tone?: string;
    hook_type?: string;
    target_audience?: string;
    series_name?: string;
    series_part?: number;
    auto_publish: boolean;
    post_id?: string;
    error?: string;
    created_at: string;
}

interface FormData {
    topic_id: string;
    post_type: string;
    style: string;
    difficulty: string;
    slide_count: number;
    instructions: string;
    // Advanced
    tone: string;
    hook_type: string;
    target_audience: string;
    video_duration: number;
    loop_type: string;
    keywords: string;
    series_name: string;
    series_part: number;
    auto_publish: boolean;
}

const INITIAL_FORM: FormData = {
    topic_id: '',
    post_type: 'TEXT_SLIDES',
    style: 'fun',
    difficulty: 'beginner',
    slide_count: 0,
    instructions: '',
    tone: '',
    hook_type: '',
    target_audience: '',
    video_duration: 0,
    loop_type: '',
    keywords: '',
    series_name: '',
    series_part: 0,
    auto_publish: true,
};

export default function Generate() {
    const [topics, setTopics] = useState<Topic[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [generating, setGenerating] = useState(false);
    const [retrying, setRetrying] = useState<string | null>(null);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [formData, setFormData] = useState<FormData>(INITIAL_FORM);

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

    const buildPayload = () => {
        const payload: any = {
            topic_id: formData.topic_id,
            post_type: formData.post_type,
            style: formData.style,
            difficulty: formData.difficulty,
            slide_count: formData.slide_count,
            auto_publish: formData.auto_publish,
        };
        if (formData.instructions) payload.instructions = formData.instructions;
        if (formData.tone) payload.tone = formData.tone;
        if (formData.hook_type) payload.hook_type = formData.hook_type;
        if (formData.target_audience) payload.target_audience = formData.target_audience;
        if (formData.post_type === 'VIDEO' && formData.video_duration > 0) payload.video_duration = formData.video_duration;
        if (formData.post_type === 'VIDEO' && formData.loop_type) payload.loop_type = formData.loop_type;
        if (formData.keywords.trim()) payload.keywords = formData.keywords.split(',').map((k: string) => k.trim()).filter(Boolean);
        if (formData.series_name.trim()) payload.series_name = formData.series_name.trim();
        if (formData.series_name.trim() && formData.series_part > 0) payload.series_part = formData.series_part;
        return payload;
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setGenerating(true);
        try {
            const res = await api.post('/admin/generate/', buildPayload());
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

    const handleRetry = async (jobId: string) => {
        setRetrying(jobId);
        try {
            const res = await api.post(`/admin/generate/${jobId}/retry`);
            await fetchJobs();
            if (res.data.error) {
                alert(`Retry failed: ${res.data.error}`);
            }
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Retry failed');
        } finally {
            setRetrying(null);
        }
    };

    const set = (field: keyof FormData, value: any) => setFormData(prev => ({ ...prev, [field]: value }));

    const getStatusIcon = (status: string) => {
        if (status === 'COMPLETED') return <CheckCircle size={18} color="#4ade80" />;
        if (status === 'FAILED') return <XCircle size={18} color="#f87171" />;
        if (status === 'RUNNING') return <Loader2 size={18} color="#60a5fa" className="spin" />;
        return null;
    };

    const getStatusColor = (status: string) => {
        if (status === 'COMPLETED') return '#4ade80';
        if (status === 'FAILED') return '#f87171';
        if (status === 'RUNNING') return '#60a5fa';
        return '#888';
    };

    const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.9rem' };
    const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' };
    const sectionLabel: React.CSSProperties = { fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#888', fontWeight: 600, marginBottom: '12px' };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>AI Content Generator</h1>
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
                    {/* === Core Settings === */}
                    <div style={gridStyle}>
                        <div>
                            <label style={labelStyle}>Topic</label>
                            <select className="input" value={formData.topic_id} onChange={e => set('topic_id', e.target.value)} required>
                                {topics.map(t => (
                                    <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={labelStyle}>Post Type</label>
                            <select
                                className="input"
                                value={formData.post_type}
                                onChange={e => {
                                    const type = e.target.value;
                                    set('post_type', type);
                                    if (type === 'VIDEO') set('slide_count', 0);
                                }}
                            >
                                <option value="TEXT_SLIDES">Text Slides</option>
                                <option value="IMAGE_CAROUSEL">Image Carousel</option>
                                <option value="VIDEO">Video</option>
                            </select>
                        </div>

                        <div>
                            <label style={labelStyle}>Style</label>
                            <select className="input" value={formData.style} onChange={e => set('style', e.target.value)}>
                                <option value="fun">Fun & Engaging</option>
                                <option value="professional">Professional</option>
                                <option value="storytelling">Storytelling</option>
                            </select>
                        </div>

                        <div>
                            <label style={labelStyle}>Difficulty</label>
                            <select className="input" value={formData.difficulty} onChange={e => set('difficulty', e.target.value)}>
                                <option value="beginner">Beginner</option>
                                <option value="intermediate">Intermediate</option>
                                <option value="advanced">Advanced</option>
                            </select>
                        </div>

                        {formData.post_type !== 'VIDEO' && (
                            <div>
                                <label style={labelStyle}>Slide Count</label>
                                <select className="input" value={formData.slide_count} onChange={e => set('slide_count', parseInt(e.target.value))}>
                                    <option value={0}>Auto (AI decides)</option>
                                    {[3, 4, 5, 6, 7, 8].map(n => (
                                        <option key={n} value={n}>{n} slides</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* === Advanced Options Toggle === */}
                    <button
                        type="button"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        style={{
                            background: 'none', border: '1px solid #333', borderRadius: '6px',
                            color: '#aaa', cursor: 'pointer', padding: '8px 16px', marginBottom: '16px',
                            display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem',
                        }}
                    >
                        {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        Advanced Options
                    </button>

                    {showAdvanced && (
                        <div style={{ borderTop: '1px solid #2a2a2a', paddingTop: '16px', marginBottom: '16px' }}>
                            {/* Content Fine-Tuning */}
                            <div style={sectionLabel}>Content Fine-Tuning</div>
                            <div style={gridStyle}>
                                <div>
                                    <label style={labelStyle}>Tone</label>
                                    <select className="input" value={formData.tone} onChange={e => set('tone', e.target.value)}>
                                        <option value="">Auto (match style)</option>
                                        <option value="casual">Casual</option>
                                        <option value="academic">Academic</option>
                                        <option value="conversational">Conversational</option>
                                        <option value="dramatic">Dramatic</option>
                                        <option value="witty">Witty</option>
                                        <option value="inspirational">Inspirational</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Hook Type</label>
                                    <select className="input" value={formData.hook_type} onChange={e => set('hook_type', e.target.value)}>
                                        <option value="">Auto (AI picks best)</option>
                                        <option value="problem_pain">Problem / Pain Point</option>
                                        <option value="benefit_promise">Benefit / Promise</option>
                                        <option value="contradiction">Contradiction</option>
                                        <option value="visual_reveal">Visual Reveal</option>
                                        <option value="pattern_interrupt">Pattern Interrupt</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={labelStyle}>Target Audience</label>
                                    <select className="input" value={formData.target_audience} onChange={e => set('target_audience', e.target.value)}>
                                        <option value="">General</option>
                                        <option value="gen_z">Gen Z (18-26)</option>
                                        <option value="millennials">Millennials (27-42)</option>
                                        <option value="professionals">Professionals</option>
                                        <option value="students">Students</option>
                                        <option value="educators">Educators</option>
                                        <option value="parents">Parents</option>
                                        <option value="senior">Adults 55+</option>
                                    </select>
                                </div>
                            </div>

                            {/* Video-specific */}
                            {formData.post_type === 'VIDEO' && (
                                <>
                                    <div style={sectionLabel}>Video Settings</div>
                                    <div style={gridStyle}>
                                        <div>
                                            <label style={labelStyle}>Duration</label>
                                            <select className="input" value={formData.video_duration} onChange={e => set('video_duration', parseInt(e.target.value))}>
                                                <option value={0}>Auto (AI decides)</option>
                                                <option value={15}>15s — Quick Tip</option>
                                                <option value={30}>30s — Standard</option>
                                                <option value={60}>60s — Deep Dive</option>
                                                <option value={90}>90s — Expert Explainer</option>
                                                <option value={180}>180s — Full Lesson</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label style={labelStyle}>Loop Type</label>
                                            <select className="input" value={formData.loop_type} onChange={e => set('loop_type', e.target.value)}>
                                                <option value="">Auto (AI picks best)</option>
                                                <option value="story">Story Loop</option>
                                                <option value="visual">Visual Loop</option>
                                                <option value="audio">Audio Loop</option>
                                            </select>
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* SEO */}
                            <div style={sectionLabel}>SEO & Discoverability</div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={labelStyle}>Target Keywords</label>
                                <input
                                    className="input"
                                    type="text"
                                    value={formData.keywords}
                                    onChange={e => set('keywords', e.target.value)}
                                    placeholder="e.g. study tips, exam prep, learning hacks (comma-separated)"
                                />
                                <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '4px' }}>
                                    Comma-separated. These will be woven into the title, caption, and content for search optimization.
                                </div>
                            </div>

                            {/* Series */}
                            <div style={sectionLabel}>Series / Episodic Content</div>
                            <div style={gridStyle}>
                                <div>
                                    <label style={labelStyle}>Series Name</label>
                                    <input
                                        className="input"
                                        type="text"
                                        value={formData.series_name}
                                        onChange={e => set('series_name', e.target.value)}
                                        placeholder='e.g. "Math Tricks You Need"'
                                    />
                                </div>
                                {formData.series_name.trim() && (
                                    <div>
                                        <label style={labelStyle}>Part Number</label>
                                        <input
                                            className="input"
                                            type="number"
                                            min={1}
                                            max={100}
                                            value={formData.series_part || ''}
                                            onChange={e => set('series_part', parseInt(e.target.value) || 0)}
                                            placeholder="e.g. 1"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Publishing */}
                            <div style={sectionLabel}>Publishing</div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '16px' }}>
                                <input
                                    type="checkbox"
                                    checked={formData.auto_publish}
                                    onChange={e => set('auto_publish', e.target.checked)}
                                    style={{ width: '18px', height: '18px', accentColor: '#9333ea' }}
                                />
                                <span style={{ fontSize: '0.9rem' }}>
                                    Publish immediately
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#888' }}>
                                    {formData.auto_publish ? '— Post goes live after generation' : '— Saved as draft for review'}
                                </span>
                            </label>
                        </div>
                    )}

                    {/* Instructions */}
                    <div style={{ marginBottom: '16px' }}>
                        <label style={labelStyle}>Additional Instructions (optional)</label>
                        <textarea
                            className="input"
                            rows={2}
                            maxLength={500}
                            value={formData.instructions}
                            onChange={e => set('instructions', e.target.value)}
                            placeholder="E.g., Focus on sleep cycles, use a countdown format, reference recent studies..."
                        />
                        <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#666', marginTop: '4px' }}>
                            {formData.instructions.length}/500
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
                            <th>Details</th>
                            <th>Created</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        {jobs.length === 0 ? (
                            <tr>
                                <td colSpan={6} style={{ textAlign: 'center', color: '#888', padding: '24px' }}>
                                    No generation jobs yet. Create your first one above!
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
                                    <td>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            <Tag label={job.style} />
                                            <Tag label={job.difficulty} />
                                            {job.tone && <Tag label={job.tone} />}
                                            {job.hook_type && <Tag label={job.hook_type.replace('_', ' ')} />}
                                            {job.target_audience && <Tag label={job.target_audience.replace('_', ' ')} />}
                                            {job.series_name && <Tag label={`${job.series_name}${job.series_part ? ` #${job.series_part}` : ''}`} />}
                                            {!job.auto_publish && <Tag label="draft" color="#f59e0b" />}
                                        </div>
                                    </td>
                                    <td style={{ fontSize: '0.85rem', color: '#888' }}>
                                        {new Date(job.created_at).toLocaleString()}
                                    </td>
                                    <td>
                                        {job.status === 'COMPLETED' && job.post_id && (
                                            <a href="/posts" style={{ color: '#60a5fa', textDecoration: 'none' }}>
                                                View Post &rarr;
                                            </a>
                                        )}
                                        {job.status === 'FAILED' && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ color: '#f87171', fontSize: '0.8rem', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={job.error}>
                                                    {job.error}
                                                </span>
                                                <button
                                                    className="btn"
                                                    onClick={() => handleRetry(job.id)}
                                                    disabled={retrying === job.id}
                                                    style={{ padding: '4px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    {retrying === job.id
                                                        ? <Loader2 size={12} className="spin" />
                                                        : <RotateCcw size={12} />}
                                                    Retry
                                                </button>
                                            </div>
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

function Tag({ label, color = '#888' }: { label: string; color?: string }) {
    return (
        <span style={{
            fontSize: '0.7rem', padding: '1px 6px', borderRadius: '3px',
            border: `1px solid ${color}33`, color, background: `${color}11`,
        }}>
            {label}
        </span>
    );
}
