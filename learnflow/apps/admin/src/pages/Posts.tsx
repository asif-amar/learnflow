import React, { useEffect, useState } from 'react';
import api, { API_URL } from '../lib/api';
import { Plus, X, Upload, Trash2 } from 'lucide-react';

export default function Posts() {
    const [posts, setPosts] = useState<any[]>([]);
    const [topics, setTopics] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        type: 'VIDEO',
        topicId: '',
        mediaUrls: [] as string[],
        content: {} as any
    });
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        fetchPosts();
        fetchTopics();
    }, []);

    const fetchPosts = () => {
        api.get('/posts/').then(res => setPosts(res.data)).catch(console.error);
    };

    const fetchTopics = () => {
        api.get('/topics/').then(res => {
            // Backend returns grouping [{ category: '...', topics: [...] }]
            // Flatten for select options
            const all = res.data.flatMap((g: any) => g.topics);
            setTopics(all);
            if (all.length > 0) setFormData(prev => ({ ...prev, topicId: all[0].id }));
        }).catch(console.error);
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const data = new FormData();
            data.append('file', file);

            setUploading(true);
            try {
                const res = await api.post('/upload/', data);
                // backend returns e.g. /public/uploads/xxx
                const url = res.data.url;
                const fullUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
                setFormData(prev => ({ ...prev, mediaUrls: [...prev.mediaUrls, fullUrl] }));
            } catch (err) {
                alert('Upload failed');
                console.error(err);
            } finally {
                setUploading(false);
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // Prepare content structure based on type
        let content = {};
        if (formData.type === 'VIDEO') {
            content = { url: formData.mediaUrls[0] || '', duration: 0 };
        } else if (formData.type === 'IMAGE_CAROUSEL') {
            content = { images: formData.mediaUrls };
        } else {
            content = { text: formData.description }; // fallback
        }

        try {
            await api.post('/posts/', {
                ...formData,
                content,
                isPublished: true
            });
            setIsModalOpen(false);
            fetchPosts();
            // Reset sensitive fields
            setFormData(prev => ({ ...prev, title: '', description: '', mediaUrls: [] }));
        } catch (err) {
            alert('Failed to create post');
            console.error(err);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this post?')) return;
        try {
            await api.delete(`/posts/${id}`);
            fetchPosts();
        } catch (err) {
            alert('Failed to delete user');
            console.error(err);
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1>Posts Management</h1>
                <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
                    <Plus size={18} /> Create Post
                </button>
            </div>

            <div className="card">
                <table>
                    <thead>
                        <tr>
                            <th>Post</th>
                            <th>Type</th>
                            <th>Topic</th>
                            <th>Media</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {posts.map(post => (
                            <tr key={post.id}>
                                <td>
                                    <div style={{ fontWeight: 'bold' }}>{post.title}</div>
                                    <div style={{ fontSize: '0.8em', color: 'gray' }}>{post.description}</div>
                                </td>
                                <td>
                                    <span style={{ fontSize: '0.8rem', padding: '2px 6px', background: '#333', borderRadius: '4px' }}>
                                        {post.type}
                                    </span>
                                </td>
                                <td>{post.topic?.name}</td>
                                <td>{post.mediaUrls.length} items</td>
                                <td>
                                    <button className="btn" style={{ padding: '4px', color: '#ff4444' }} onClick={() => handleDelete(post.id)}>
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                            <h2>Create New Post</h2>
                            <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'white' }}><X /></button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>Title</label>
                                <input className="input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required placeholder="Enter post title" />
                            </div>

                            <div style={{ marginBottom: '15px' }}>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>Description</label>
                                <textarea className="input" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} required placeholder="Enter description" />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>Type</label>
                                    <select className="input" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                        <option value="VIDEO">Video</option>
                                        <option value="IMAGE_CAROUSEL">Image Carousel</option>
                                        <option value="TEXT_SLIDES">Text Slides</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>Topic</label>
                                    <select className="input" value={formData.topicId} onChange={e => setFormData({ ...formData, topicId: e.target.value })}>
                                        {topics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>Media</label>
                                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }}>
                                    {formData.mediaUrls.map((url, i) => (
                                        <div key={i} style={{ width: '80px', height: '80px', background: '#333', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                                            <img src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    ))}
                                    <label style={{
                                        width: '80px', height: '80px',
                                        border: '2px dashed #555', borderRadius: '8px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        cursor: 'pointer', background: uploading ? '#222' : 'transparent',
                                        transition: 'all 0.2s'
                                    }}>
                                        <input type="file" hidden onChange={handleFileChange} />
                                        {uploading ? <div className="loader">...</div> : <Upload size={20} color="#888" />}
                                    </label>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'gray', marginTop: '5px' }}>
                                    {formData.type === 'VIDEO' ? 'Upload 1 video file' : 'Upload images for carousel'}
                                </div>
                            </div>

                            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>Create Post</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
