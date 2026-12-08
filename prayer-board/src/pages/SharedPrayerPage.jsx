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
    const [errorStatus, setErrorStatus] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const fetchShared = async () => {
            try {
                setLoading(true);
                setErrorStatus(null);
                const data = await shareAPI.getShared(token);
                setRequest(data.request);
            } catch (err) {
                console.error('Shared prayer load failed:', err);
                setErrorStatus(err.statusCode || 'network');
            } finally {
                setLoading(false);
            }
        };
        fetchShared();
    }, [token, reloadKey]);

    if (loading) {
        return (
            <div className="shared-page">
                <Header />
                <main id="main" className="shared-loading" tabIndex={-1}>
                    <Loader2 size={32} className="spinner" aria-hidden="true" />
                    <p>{t('share.loading') || t('prayerWall.loading')}</p>
                </main>
            </div>
        );
    }

    if (errorStatus) {
        const isNotFound = errorStatus === 404;
        return (
            <div className="shared-page">
                <Header />
                <main id="main" className="shared-error" tabIndex={-1}>
                    <AlertCircle size={48} aria-hidden="true" />
                    <h1>{isNotFound ? t('share.notFound') : t('errors.loading')}</h1>
                    <p>{isNotFound ? t('share.notAvailable') : t('errors.generic')}</p>
                    <div className="shared-error-actions">
                        {!isNotFound && (
                            <button
                                type="button"
                                className="btn btn--secondary shared-cta-btn"
                                onClick={() => setReloadKey((key) => key + 1)}
                            >
                                {t('prayerWall.retry')}
                            </button>
                        )}
                        <Link to="/" className="btn btn--primary shared-cta-btn">{t('share.visitWall')}</Link>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="shared-page">
            <Header />

            <main className="shared-content" id="main" tabIndex={-1}>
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
