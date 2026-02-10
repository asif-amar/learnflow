import { useEffect, useState } from 'react';
import api, { API_URL } from '../lib/api';
import { Plus, X, Upload, Trash2, ChevronDown, ChevronUp, Play, Image as ImageIcon, FileText, Smartphone } from 'lucide-react';

// Types for post content
interface TextSlide {
    headline: string;
    body: string;
    backgroundColor?: string;
    background_color?: string;
    icon?: string;
}

// Note: PostContent structure is handled dynamically in getPostItems

// Gradient mappings similar to mobile app
const GRADIENT_MAP: Record<string, [string, string]> = {
    blue: ['#0F2027', '#203A43'],
    purple: ['#1A0533', '#2D1B69'],
    teal: ['#0B3D3B', '#145A5A'],
    green: ['#0B2B1A', '#1A4D2E'],
    '#1a1a2e': ['#1a1a2e', '#2a2a4e'],
    '#16213e': ['#16213e', '#1e3050'],
    '#0f3460': ['#0f3460', '#1a4a80'],
    '#1b4332': ['#1b4332', '#2d6b4f'],
    '#3d0066': ['#3d0066', '#5a0099'],
    '#4a1942': ['#4a1942', '#6b2d62'],
};

function resolveGradient(bg: string): [string, string] {
    const key = bg?.toLowerCase() || 'purple';
    if (GRADIENT_MAP[key]) return GRADIENT_MAP[key];
    if (key.startsWith('#')) return [key, `${key}99`];
    return GRADIENT_MAP.purple;
}

// Helper: Get slides/images for a post
function getPostItems(post: any): { type: 'slide' | 'image' | 'video'; items: any[] } {
    try {
        const content = typeof post.content === 'string' ? JSON.parse(post.content) : post.content;

        if (post.type === 'TEXT_SLIDES') {
            const slides = content?.slides || (Array.isArray(content) ? content : []);
            return { type: 'slide', items: slides };
        } else if (post.type === 'IMAGE_CAROUSEL') {
            const images = content?.images || post.mediaUrls || [];
            return { type: 'image', items: images };
        } else {
            const videoUrl = post.mediaUrls?.[0] || content?.url;
            return { type: 'video', items: videoUrl ? [videoUrl] : [] };
        }
    } catch {
        return { type: 'video', items: [] };
    }
}

// Type config similar to mobile app
const TYPE_CONFIG: Record<string, { icon: any; color: string; label: string }> = {
    VIDEO: { icon: Play, color: '#FDCB6E', label: 'VIDEO' },
    IMAGE_CAROUSEL: { icon: ImageIcon, color: '#6C5CE7', label: 'GALLERY' },
    TEXT_SLIDES: { icon: FileText, color: '#00D2D3', label: 'SLIDES' },
};

// Mini Phone Component (for Flow Mode)
function MiniPhone({
    post,
    slide,
    slideIndex,
    totalSlides,
    size = 'small'
}: {
    post: any;
    slide: any;
    slideIndex: number;
    totalSlides: number;
    size?: 'small' | 'large';
}) {
    const isLarge = size === 'large';
    const width = isLarge ? 280 : 160;
    const height = isLarge ? 560 : 320;
    const config = TYPE_CONFIG[post.type] || TYPE_CONFIG.VIDEO;
    const IconComponent = config.icon;
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

    const renderSlideContent = () => {
        if (post.type === 'TEXT_SLIDES') {
            const [colorStart, colorEnd] = resolveGradient(
                slide?.backgroundColor || slide?.background_color || 'purple'
            );
            return (
                <div style={{
                    height: '100%',
                    background: `linear-gradient(135deg, ${colorStart} 0%, ${colorEnd} 100%)`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: isLarge ? '24px' : '12px',
                    position: 'relative'
                }}>
                    <h3 style={{
                        color: 'white',
                        fontSize: isLarge ? '18px' : '11px',
                        fontWeight: 'bold',
                        marginBottom: isLarge ? '12px' : '6px',
                        lineHeight: 1.3
                    }}>
                        {slide?.headline || 'No headline'}
                    </h3>
                    <p style={{
                        color: 'rgba(255, 255, 255, 0.8)',
                        fontSize: isLarge ? '14px' : '9px',
                        lineHeight: 1.5,
                        display: '-webkit-box',
                        WebkitLineClamp: isLarge ? 6 : 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                    }}>
                        {slide?.body || 'No body text'}
                    </p>
                </div>
            );
        } else if (post.type === 'IMAGE_CAROUSEL') {
            return (
                <div style={{ height: '100%', background: '#0a0a0a', position: 'relative' }}>
                    {slide ? (
                        <img
                            src={slide}
                            alt={`Image ${slideIndex + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            background: '#1a1a2e'
                        }}>
                            <ImageIcon size={isLarge ? 48 : 24} color="rgba(255,255,255,0.3)" />
                        </div>
                    )}
                </div>
            );
        } else {
            const videoSrc = slide && !slide.startsWith('data:') ? `${API_URL}${slide}` : slide;
            return (
                <div style={{ height: '100%', background: '#0a0a0a', position: 'relative' }}>
                    {videoSrc ? (
                        <video
                            src={videoSrc}
                            controls
                            loop
                            playsInline
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    ) : (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%)',
                        }}>
                            <Play size={isLarge ? 32 : 18} color="white" fill="white" />
                        </div>
                    )}
                </div>
            );
        }
    };

    return (
        <div style={{
            width,
            height,
            background: '#000',
            borderRadius: isLarge ? '36px' : '20px',
            padding: isLarge ? '8px' : '4px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1)',
            flexShrink: 0,
            position: 'relative'
        }}>
            {/* Slide number badge */}
            <div style={{
                position: 'absolute',
                top: isLarge ? '-12px' : '-8px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: config.color,
                color: '#000',
                padding: isLarge ? '4px 12px' : '2px 8px',
                borderRadius: '12px',
                fontSize: isLarge ? '12px' : '10px',
                fontWeight: 700,
                zIndex: 30
            }}>
                {slideIndex + 1} / {totalSlides}
            </div>

            {/* Phone inner frame */}
            <div style={{
                width: '100%',
                height: '100%',
                background: '#0a0a0a',
                borderRadius: isLarge ? '28px' : '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
            }}>
                {/* Status bar with notch */}
                <div style={{
                    height: isLarge ? '44px' : '24px',
                    background: 'rgba(0, 0, 0, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 10
                }}>
                    <div style={{
                        width: isLarge ? '100px' : '50px',
                        height: isLarge ? '28px' : '14px',
                        background: '#000',
                        borderRadius: isLarge ? '20px' : '10px'
                    }} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, position: 'relative' }}>
                    {renderSlideContent()}
                </div>

                {/* Bottom overlay - only on large */}
                {isLarge && (
                    <div style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: 'linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, transparent 100%)',
                        padding: '60px 16px 24px',
                        zIndex: 5
                    }}>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                            <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '20px',
                                background: `${config.color}30`,
                                color: config.color,
                                fontSize: '11px',
                                fontWeight: 600
                            }}>
                                <IconComponent size={12} />
                                {config.label}
                            </span>
                        </div>
                        <h4 style={{
                            color: 'white',
                            fontSize: '16px',
                            fontWeight: 'bold',
                            marginBottom: '6px',
                            lineHeight: 1.3
                        }}>
                            {post.title}
                        </h4>

                        {/* Description Overlay */}
                        <div style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '13px', lineHeight: 1.4 }}>
                            {(() => {
                                // Extract description
                                const isJson = post.content && (typeof post.content === 'string') && (post.content.trim().startsWith('{') || post.content.trim().startsWith('['));
                                const description = post.description || (!isJson ? post.content : '');

                                if (!description) return null;

                                return (
                                    <>
                                        <span style={{
                                            display: '-webkit-box',
                                            WebkitLineClamp: isDescriptionExpanded ? 'unset' : 2,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden'
                                        }}>
                                            {description}
                                        </span>
                                        {description.length > 80 && !isDescriptionExpanded && (
                                            <div
                                                onClick={(e) => { e.stopPropagation(); setIsDescriptionExpanded(true); }}
                                                style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.9em', marginTop: '2px', fontWeight: 600, cursor: 'pointer' }}
                                            >
                                                See more
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                )}

                {/* Home indicator */}
                <div style={{
                    position: 'absolute',
                    bottom: isLarge ? '8px' : '4px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: isLarge ? '120px' : '60px',
                    height: isLarge ? '4px' : '3px',
                    background: 'rgba(255, 255, 255, 0.3)',
                    borderRadius: '2px',
                    zIndex: 20
                }} />
            </div>
        </div>
    );
}

// Phone Preview Component with Two Modes
function PhonePreview({ post }: { post: any }) {
    const [viewMode, setViewMode] = useState<'single' | 'flow'>('single');
    const [activeSlide, setActiveSlide] = useState(0);

    const { items } = getPostItems(post);
    const totalItems = items.length || 1;
    const config = TYPE_CONFIG[post.type] || TYPE_CONFIG.VIDEO;

    const handlePrevSlide = () => {
        setActiveSlide(prev => (prev > 0 ? prev - 1 : totalItems - 1));
    };

    const handleNextSlide = () => {
        setActiveSlide(prev => (prev < totalItems - 1 ? prev + 1 : 0));
    };

    return (
        <div style={{
            padding: '24px',
            background: 'linear-gradient(180deg, rgba(147, 51, 234, 0.05) 0%, rgba(0, 0, 0, 0) 100%)'
        }}>
            {/* Mode Toggle */}
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                marginBottom: '24px',
                gap: '8px'
            }}>
                <button
                    onClick={() => setViewMode('single')}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: 'none',
                        background: viewMode === 'single' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.1)',
                        color: viewMode === 'single' ? 'white' : 'rgba(255, 255, 255, 0.7)',
                        cursor: 'pointer',
                        fontWeight: 500,
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.2s'
                    }}
                >
                    <Smartphone size={14} />
                    Single View
                </button>
                <button
                    onClick={() => setViewMode('flow')}
                    style={{
                        padding: '8px 16px',
                        borderRadius: '20px',
                        border: 'none',
                        background: viewMode === 'flow' ? 'var(--primary)' : 'rgba(255, 255, 255, 0.1)',
                        color: viewMode === 'flow' ? 'white' : 'rgba(255, 255, 255, 0.7)',
                        cursor: 'pointer',
                        fontWeight: 500,
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.2s'
                    }}
                >
                    <FileText size={14} />
                    Flow View ({totalItems} slides)
                </button>
            </div>

            {/* Single Phone Mode */}
            {viewMode === 'single' && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '24px'
                }}>
                    {/* Previous Button */}
                    {totalItems > 1 && (
                        <button
                            onClick={handlePrevSlide}
                            style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                border: 'none',
                                background: 'rgba(255, 255, 255, 0.1)',
                                color: 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s',
                                fontSize: '20px'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                        >
                            ←
                        </button>
                    )}

                    {/* Phone */}
                    <MiniPhone
                        post={post}
                        slide={items[activeSlide]}
                        slideIndex={activeSlide}
                        totalSlides={totalItems}
                        size="large"
                    />

                    {/* Next Button */}
                    {totalItems > 1 && (
                        <button
                            onClick={handleNextSlide}
                            style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                border: 'none',
                                background: 'rgba(255, 255, 255, 0.1)',
                                color: 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s',
                                fontSize: '20px'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--primary)'}
                            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                        >
                            →
                        </button>
                    )}
                </div>
            )}

            {/* Flow Mode - Multiple Small Phones */}
            {viewMode === 'flow' && (
                <div style={{ position: 'relative' }}>
                    {/* Scroll hint gradient left */}
                    <div style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: '60px',
                        background: 'linear-gradient(to right, var(--bg-dark), transparent)',
                        zIndex: 5,
                        pointerEvents: 'none'
                    }} />

                    {/* Scroll hint gradient right */}
                    <div style={{
                        position: 'absolute',
                        right: 0,
                        top: 0,
                        bottom: 0,
                        width: '60px',
                        background: 'linear-gradient(to left, var(--bg-dark), transparent)',
                        zIndex: 5,
                        pointerEvents: 'none'
                    }} />

                    {/* Scrollable container */}
                    <div style={{
                        display: 'flex',
                        gap: '20px',
                        overflowX: 'auto',
                        padding: '20px 40px',
                        scrollBehavior: 'smooth',
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'var(--primary) transparent'
                    }}>
                        {items.length > 0 ? (
                            items.map((item, index) => (
                                <div key={index} style={{ position: 'relative' }}>
                                    <MiniPhone
                                        post={post}
                                        slide={item}
                                        slideIndex={index}
                                        totalSlides={totalItems}
                                        size="small"
                                    />
                                    {/* Arrow between phones */}
                                    {index < items.length - 1 && (
                                        <div style={{
                                            position: 'absolute',
                                            right: '-20px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: config.color,
                                            fontSize: '24px',
                                            zIndex: 10
                                        }}>
                                            →
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <MiniPhone
                                post={post}
                                slide={null}
                                slideIndex={0}
                                totalSlides={1}
                                size="small"
                            />
                        )}
                    </div>

                    {/* Scroll indicator */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        marginTop: '16px',
                        gap: '12px',
                        alignItems: 'center',
                        color: 'rgba(255, 255, 255, 0.5)',
                        fontSize: '13px'
                    }}>
                        <span>← Scroll horizontally to see all slides →</span>
                    </div>
                </div>
            )}

            {/* Post Info */}
            <div style={{
                marginTop: '24px',
                padding: '16px',
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
            }}>
                <div>
                    <h4 style={{ color: 'white', margin: 0, marginBottom: '4px' }}>{post.title}</h4>
                </div>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '6px 12px',
                        borderRadius: '20px',
                        background: `${config.color}20`,
                        color: config.color,
                        fontSize: '12px',
                        fontWeight: 600
                    }}>
                        {config.label}
                    </span>
                    {post.topic?.name && (
                        <span style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            background: 'rgba(255, 255, 255, 0.1)',
                            color: 'rgba(255, 255, 255, 0.7)',
                            fontSize: '12px'
                        }}>
                            {post.topic.name}
                        </span>
                    )}
                    <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '12px' }}>
                        {totalItems} {totalItems === 1 ? 'slide' : 'slides'}
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function Posts() {
    const [posts, setPosts] = useState<any[]>([]);
    const [topics, setTopics] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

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
            alert('Failed to delete post');
            console.error(err);
        }
    };

    const togglePreview = (postId: string) => {
        setExpandedPostId(expandedPostId === postId ? null : postId);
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
                            <th style={{ width: '40px' }}></th>
                            <th>Post</th>
                            <th>Type</th>
                            <th>Topic</th>
                            <th>Media</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {posts.map(post => (
                            <>
                                <tr key={post.id} style={{
                                    cursor: 'pointer',
                                    transition: 'background 0.2s'
                                }}>
                                    <td>
                                        <button
                                            className="btn"
                                            onClick={() => togglePreview(post.id)}
                                            style={{
                                                padding: '6px',
                                                background: expandedPostId === post.id ? 'var(--primary)' : 'transparent',
                                                transition: 'all 0.2s'
                                            }}
                                            title="Preview post"
                                        >
                                            {expandedPostId === post.id ? (
                                                <ChevronUp size={16} />
                                            ) : (
                                                <ChevronDown size={16} />
                                            )}
                                        </button>
                                    </td>
                                    <td>
                                        <div style={{ fontWeight: 'bold' }}>{post.title}</div>
                                        <div style={{ fontSize: '0.8em', color: 'gray' }}>{post.description}</div>
                                    </td>
                                    <td>
                                        <span style={{
                                            fontSize: '0.8rem',
                                            padding: '4px 10px',
                                            background: post.type === 'TEXT_SLIDES' ? '#00D2D320' :
                                                post.type === 'IMAGE_CAROUSEL' ? '#6C5CE720' : '#FDCB6E20',
                                            color: post.type === 'TEXT_SLIDES' ? '#00D2D3' :
                                                post.type === 'IMAGE_CAROUSEL' ? '#6C5CE7' : '#FDCB6E',
                                            borderRadius: '20px',
                                            fontWeight: 500
                                        }}>
                                            {post.type}
                                        </span>
                                    </td>
                                    <td>{post.topic?.name}</td>
                                    <td>{getPostItems(post).items.length || 0} {post.type === 'TEXT_SLIDES' ? 'slides' : post.type === 'IMAGE_CAROUSEL' ? 'images' : 'media'}</td>
                                    <td>
                                        <button className="btn" style={{ padding: '4px', color: '#ff4444' }} onClick={() => handleDelete(post.id)}>
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                                {/* Preview row */}
                                {expandedPostId === post.id && (
                                    <tr key={`${post.id}-preview`}>
                                        <td colSpan={6} style={{
                                            padding: 0,
                                            background: 'var(--bg-dark)',
                                            borderBottom: '2px solid var(--primary)'
                                        }}>
                                            <PhonePreview post={post} />
                                        </td>
                                    </tr>
                                )}
                            </>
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
