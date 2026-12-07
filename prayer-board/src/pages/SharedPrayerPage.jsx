import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { User, Loader2, AlertCircle, Flame } from 'lucide-react';
import { HeartIcon, SendIcon } from '../components/ui/animated-state-icons';
import { shareAPI } from '../api';
import { motion as m } from 'framer-motion';
import { useToast } from '../hooks/useToast';
import { usePrayerResponse } from '../hooks/usePrayerResponse';
import Header from '../components/Header';
import './SharedPrayerPage.css';

const SharedPrayerCard = ({ request, token, timeAgo }) => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { count, hasPrayed, isPending, togglePray } = usePrayerResponse({
        requestId: request.id,
        initialCount: request.prayedCount,
        transport: {
            pray: () => shareAPI.prayShared(token),
            unpray: () => shareAPI.unprayShared(token),
        },
    });

    const handlePray = async () => {
        if (isPending) return;

        const wasPrayed = hasPrayed;

        try {
            const result = await togglePray();

            if (!wasPrayed) {
                showToast(result.message || t('notifications.prayed'), 'success');
            }
        } catch (error) {
            if (error.statusCode === 429) {
                showToast(t('auth.errors.rateLimit'), 'warning');
            } else {
                showToast(error.message || t('errors.pray'), 'error');
            }
        }
    };

    return (
        <m.article
            className="shared-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
        >
            <header className="shared-card-header">
                <div className="shared-author">
                    {request.isAnonymous ? (
                        <>
                            <div className="author-avatar anonymous" aria-hidden="true">
                                <User size={20} />
                            </div>
                            <span className="author-name">{t('prayerCard.anonymous')}</span>
                        </>
                    ) : (
                        <>
                            <div className="author-avatar" aria-hidden="true">
                                {request.authorName.charAt(0).toUpperCase()}
                            </div>
                            <span className="author-name">{request.authorName}</span>
                        </>
                    )}
                </div>
                <time className="time-ago" dateTime={request.createdAt}>{timeAgo}</time>
            </header>

            <div className="shared-card-body">
                <p>{request.body}</p>
            </div>

            {request.status === 'answered' && request.testimony && (
                <div className="shared-card-testimony">
                    <strong>
                        <Flame size={16} strokeWidth={2.5} />
                        {t('prayerCard.testimony')}
                    </strong>
                    <p>{request.testimony}</p>
                </div>
            )}

            <footer className="shared-card-footer">
                <button
                    className={`shared-pray-btn ${hasPrayed ? 'prayed' : ''}`}
                    onClick={handlePray}
                    disabled={isPending}
                    aria-label={hasPrayed ? t('share.prayed') : t('share.prayButton')}
                >
                    <HeartIcon size={24} isFilled={hasPrayed} />
                    <span>{hasPrayed ? t('share.prayed') : t('share.prayButton')}</span>
                    <span className="pray-count">{count}</span>
                </button>
            </footer>
        </m.article>
    );
};

const SharedPrayerPage = () => {
    const { token } = useParams();
    const { t, i18n } = useTranslation();
    const { showToast } = useToast();
    const [request, setRequest] = useState(null);
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Guest comment form
    const [guestName, setGuestName] = useState('');
    const [commentBody, setCommentBody] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const commentsEndRef = useRef(null);

    useEffect(() => {
        const fetchShared = async () => {
            try {
                setLoading(true);
                const data = await shareAPI.getShared(token);
                setRequest(data.request);
                setComments(data.comments);
            } catch (err) {
                setError(err.statusCode === 404
                    ? t('share.notAvailable')
                    : t('errors.loading')
                );
            } finally {
                setLoading(false);
            }
        };
        fetchShared();
    }, [token, t]);

    const handleComment = async (e) => {
        e.preventDefault();
        if (!commentBody.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const data = await shareAPI.commentShared(token, commentBody, guestName || 'A Friend');
            setComments(prev => [...prev, data.comment]);
            setCommentBody('');
            setTimeout(() => {
                commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        } catch (err) {
            showToast(err.message || 'Failed to add comment', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <m.div className="shared-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <Header />
                <div className="shared-loading">
                    <Loader2 size={32} className="spinner" />
                    <p>{t('share.loading') || t('prayerWall.loading')}</p>
                </div>
            </m.div>
        );
    }

    if (error) {
        return (
            <m.div className="shared-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <Header />
                <div className="shared-error">
                    <AlertCircle size={48} />
                    <h2>{t('share.notFound')}</h2>
                    <p>{error}</p>
                    <Link to="/" className="shared-cta-btn">{t('share.visitWall')}</Link>
                </div>
            </m.div>
        );
    }

    const timeAgo = formatDistanceToNow(new Date(request.createdAt), { 
        addSuffix: true,
        locale: i18n.language.startsWith('es') ? es : enUS
    });

    return (
        <m.div className="shared-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Header />

            <main className="shared-content">
                <m.div 
                    className="shared-banner"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <p>{t('share.title')}</p>
                </m.div>

                <SharedPrayerCard request={request} token={token} timeAgo={timeAgo} />

                {/* CTA */}
                <m.section 
                    className="shared-cta"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <p>{t('share.joinCta')}</p>
                    <Link to="/register" className="shared-cta-btn">{t('share.createAccount')}</Link>
                </m.section>

                {/* Comments */}
                <m.section 
                    className="shared-comments" 
                    aria-label="Comments and encouragement"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                >
                    <h3>{t('share.encouragement')} ({comments.length})</h3>

                    <div className="shared-comments-list">
                        {comments.length === 0 ? (
                            <p className="empty-comments">{t('share.emptyComments')}</p>
                        ) : (
                            comments.map(comment => (
                                <div key={comment.id} className="shared-comment">
                                    <div className="shared-comment-author">
                                        <strong>{comment.authorName}</strong>
                                        <time>{formatDistanceToNow(new Date(comment.createdAt), {
                                            addSuffix: true,
                                            locale: i18n.language.startsWith('es') ? es : enUS
                                        })}</time>
                                    </div>
                                    <p>{comment.body}</p>
                                </div>
                            ))
                        )}
                        <div ref={commentsEndRef} />
                    </div>

                    <form className="shared-comment-form" onSubmit={handleComment}>
                        <input
                            type="text"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder={t('share.namePlaceholder')}
                            maxLength={50}
                            className="guest-name-input"
                        />
                        <div className="comment-input-row">
                            <textarea
                                value={commentBody}
                                onChange={(e) => setCommentBody(e.target.value)}
                                placeholder={t('share.commentPlaceholder')}
                                maxLength={500}
                                rows={2}
                                disabled={isSubmitting}
                            />
                            <button
                                type="submit"
                                disabled={!commentBody.trim() || isSubmitting}
                                className="send-comment-btn"
                                aria-label="Send comment"
                            >
                                <SendIcon size={20} isSent={false} />
                            </button>
                        </div>
                    </form>
                </m.section>
            </main>
        </m.div>
    );
};

export default SharedPrayerPage;
