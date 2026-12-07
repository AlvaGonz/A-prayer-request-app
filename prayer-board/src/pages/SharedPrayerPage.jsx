import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { shareAPI } from '../api';
import { motion as m } from 'framer-motion';
import Header from '../components/Header';
import RequestDisplay from '../components/RequestDisplay';
import { usePageMeta } from '../hooks/usePageMeta';
import './SharedPrayerPage.css';

const SharedPrayerPage = () => {
    const { token } = useParams();
    const { t, i18n } = useTranslation();

    usePageMeta({
        title: 'Shared Prayer Request | Prayer Board',
        description: 'A prayer request shared with you. Pray and encourage one another.',
        path: `/shared/${token}`,
        noindex: true,
        language: i18n.language,
    });
    const [request, setRequest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchShared = async () => {
            try {
                setLoading(true);
                const data = await shareAPI.getShared(token);
                setRequest(data.request);
            } catch (err) {
                setError(err.statusCode === 404 ? 'share.notAvailable' : 'errors.loading');
            } finally {
                setLoading(false);
            }
        };
        fetchShared();
    }, [token]);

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
                    <p>{t(error)}</p>
                    <Link to="/" className="shared-cta-btn">{t('share.visitWall')}</Link>
                </div>
            </m.div>
        );
    }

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

                <RequestDisplay
                    request={request}
                    initialCommentsOpen
                    prayTransport={{
                        pray: () => shareAPI.prayShared(token),
                        unpray: () => shareAPI.unprayShared(token),
                    }}
                    capabilities={{
                        canPray: true,
                        canComment: true,
                        canMarkAnswered: false,
                        canShare: false,
                        canModerate: false,
                        viewerName: '',
                    }}
                />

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
            </main>
        </m.div>
    );
};

export default SharedPrayerPage;
