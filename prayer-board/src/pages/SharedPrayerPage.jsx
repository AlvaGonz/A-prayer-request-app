import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { shareAPI } from '../api';
import Header from '../components/Header';
import AnimatedCandle from '../components/AnimatedCandle';
import RequestDisplay from '../components/RequestDisplay';
import { usePageMeta } from '../hooks/usePageMeta';
import './SharedPrayerPage.css';

const SharedPrayerPage = () => {
    const { token } = useParams();
    const { t, i18n } = useTranslation();

    usePageMeta({
        title: 'Petición compartida | Prayer Board',
        description: 'Una petición de oración compartida contigo. Ora y anima a los demás.',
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
            <div className="shared-page">
                <Header />
                <div className="shared-loading">
                    <Loader2 size={32} className="spinner" aria-hidden="true" />
                    <p>{t('share.loading') || t('prayerWall.loading')}</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="shared-page">
                <Header />
                <div className="shared-error">
                    <AlertCircle size={48} aria-hidden="true" />
                    <h1>{t('share.notFound')}</h1>
                    <p>{t(error)}</p>
                    <Link to="/" className="btn btn--primary shared-cta-btn">{t('share.visitWall')}</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="shared-page">
            <Header />

            <main className="shared-content">
                <header className="shared-banner">
                    <AnimatedCandle size={56} className="shared-candle" />
                    <h1>{t('share.title')}</h1>
                </header>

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

                <section className="shared-cta">
                    <p>{t('share.joinCta')}</p>
                    <Link to="/register" className="btn btn--primary shared-cta-btn">{t('share.createAccount')}</Link>
                </section>
            </main>
        </div>
    );
};

export default SharedPrayerPage;
