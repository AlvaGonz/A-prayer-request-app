import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pause, Play, SkipForward } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { motion as m, useReducedMotion } from 'framer-motion';
import Header from '../components/Header';
import AnimatedCandle from '../components/AnimatedCandle';
import PrayerRequestCard from '../components/PrayerRequestCard';
import PrayerRequestSkeleton from '../components/PrayerRequestSkeleton';
import NewPrayerRequestForm from '../components/NewPrayerRequestForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { usePrayerRequests, useUpdatePrayerStatus, useDeletePrayerRequest } from '../hooks/usePrayerRequests';
import { queryKeys } from '../lib/queryKeys';
import { usePageMeta } from '../hooks/usePageMeta';
import { TextLoop } from '../components/ui/text-loop';
import './PrayerWallPage.css';

const PrayerWallPage = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [columnCount, setColumnCount] = useState(3);
  const [statusFilter, setStatusFilter] = useState('open');
  const [loopPaused, setLoopPaused] = useState(false);
  const [intentionAdvance, setIntentionAdvance] = useState(0);
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  usePageMeta({
    title: 'Muro de Oración Comunitario | Prayer Board',
    description: 'Comparte tu petición de oración, de forma anónima si lo prefieres, y ora por los demás. Un muro de oración comunitario abierto a todos.',
    path: '/',
    language: i18n.language,
  });

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
  } = usePrayerRequests(statusFilter);

  const updateMutation = useUpdatePrayerStatus();
  const deleteMutation = useDeletePrayerRequest();

  const requests = useMemo(() => {
    return data ? data.pages.flatMap((page) => page.requests) : [];
  }, [data]);

  const loading = status === 'pending';
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (error) console.error('Prayer wall load failed:', error);
  }, [error]);

  useEffect(() => {
    if (!isAdmin && ['hidden', 'archived'].includes(statusFilter)) {
      // The admin tabs vanish on logout; fall back to the public list.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatusFilter('open');
    }
  }, [isAdmin, statusFilter]);

  const filterTabs = useMemo(() => {
    const tabs = [
      { id: 'open', label: t('prayerWall.filterPending') },
      { id: 'answered', label: t('prayerWall.filterAnswered') },
    ];
    if (isAdmin) {
      tabs.push({ id: 'hidden', label: t('prayerWall.filterHidden') });
      tabs.push({ id: 'archived', label: t('prayerWall.filterArchived') });
    }
    return tabs;
  }, [t, isAdmin]);

  // --- Virtualization Layout Logic ---
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) setColumnCount(1);
      else if (width < 1100) setColumnCount(2);
      else setColumnCount(3);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const rows = React.useMemo(() => {
    const chunks = [];
    for (let i = 0; i < requests.length; i += columnCount) {
      chunks.push(requests.slice(i, i + columnCount));
    }
    return chunks;
  }, [requests, columnCount]);

  const rowVirtualizer = useWindowVirtualizer({
    count: rows.length + 1,
    estimateSize: () => 220, // Approximate row height
    overscan: 3,
  });

  // --- Robust Infinite Scroll via IntersectionObserver ---
  const sentinelRef = useRef(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '400px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // --- Custom Mutation Handlers ---
  const handleNewRequest = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.allPrayerRequests() });
    showToast(t('prayerWall.posted'), 'success');
  };

  const handleUpdateStatus = async (requestId, reqStatus) => {
    updateMutation.mutate({ requestId, data: { status: reqStatus }, user }, {
      onError: (err) => {
        console.error('Update request failed:', err);
        showToast(t('errors.generic'), 'error');
      }
    });
  };

  const handleDelete = async (requestId) => {
    deleteMutation.mutate({ requestId, user }, {
      onError: (err) => {
        console.error('Delete request failed:', err);
        showToast(t('errors.generic'), 'error');
      }
    });
  };

  const handleFilterChange = (nextFilter) => {
    if (nextFilter === statusFilter) return;
    setStatusFilter(nextFilter);
    window.scrollTo({ top: 0 });
  };

  const handleTabKeyDown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = filterTabs.findIndex((tab) => tab.id === statusFilter);
    let next = current;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = filterTabs.length - 1;
    else if (event.key === 'ArrowRight') next = (current + 1) % filterTabs.length;
    else next = (current - 1 + filterTabs.length) % filterTabs.length;
    handleFilterChange(filterTabs[next].id);
    document.getElementById(`filter-tab-${filterTabs[next].id}`)?.focus();
  };

  const emptyCopy = {
    open: t('prayerWall.empty'),
    answered: t('prayerWall.emptyAnswered'),
    hidden: t('prayerWall.emptyHidden'),
    archived: t('prayerWall.emptyArchived'),
  }[statusFilter] || t('prayerWall.empty');
  const isModerationFilter = statusFilter === 'hidden' || statusFilter === 'archived';

  // One warm entrance for the wall lead: role beats rather than a uniform
  // stagger, and no travel at all when the reader prefers reduced motion.
  const reduceMotion = useReducedMotion();
  const beat = (delay, duration, distance) => ({
    hidden: { opacity: 0, y: reduceMotion ? 0 : distance },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration, delay, ease: [0.16, 1, 0.3, 1] },
    },
  });
  const entranceParent = { hidden: {}, visible: {} };
  const titleBeat = beat(0, 0.3, 10);
  const intentionsBeat = beat(0.04, 0.26, 6);
  const supportBeat = beat(0.08, 0.22, 4);
  const candleBeat = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.2 } },
  };

  return (
    <div className="prayer-wall-page">
      <Header />

      <main className="wall-content" id="main" tabIndex={-1}>
        <m.div
          className="wall-header"
          variants={entranceParent}
          initial="hidden"
          animate="visible"
        >
          <div className="wall-intro">
            <m.h1 className="wall-title" variants={titleBeat}>{t('prayerWall.title')}</m.h1>
            <m.div className="wall-intentions" variants={intentionsBeat}>
              {t('prayerWall.loopPrefix')}
              <TextLoop interval={6} paused={loopPaused} advance={intentionAdvance}>
                <span>{t('prayerWall.loopItems.enemies')}</span>
                <span>{t('prayerWall.loopItems.friends')}</span>
                <span>{t('prayerWall.loopItems.family')}</span>
                <span>{t('prayerWall.loopItems.brothers')}</span>
                <span>{t('prayerWall.loopItems.inlaws')}</span>
                <span>{t('prayerWall.loopItems.change')}</span>
                <span>{t('prayerWall.loopItems.stray')}</span>
                <span>{t('prayerWall.loopItems.stranger')}</span>
                <span>{t('prayerWall.loopItems.forgiveness')}</span>
                <span>{t('prayerWall.loopItems.yourself')}</span>
                <span>{t('prayerWall.loopItems.healing')}</span>
                <span>{t('prayerWall.loopItems.guidance')}</span>
                <span>{t('prayerWall.loopItems.provision')}</span>
                <span>{t('prayerWall.loopItems.protection')}</span>
                <span>{t('prayerWall.loopItems.strength')}</span>
                <span>{t('prayerWall.loopItems.baptism')}</span>
                <span>{t('prayerWall.loopItems.wisdom')}</span>
                <span>{t('prayerWall.loopItems.todie')}</span>
                <span>{t('prayerWall.loopItems.obidience')}</span>
                <span>{t('prayerWall.loopItems.will')}</span>
                <span>{t('prayerWall.loopItems.desire')}</span>
                <span>{t('prayerWall.loopItems.leaders')}</span>
                <span>{t('prayerWall.loopItems.widows')}</span>
                <span>{t('prayerWall.loopItems.lost')}</span>
                <span>{t('prayerWall.loopItems.sick')}</span>
                <span>{t('prayerWall.loopItems.persecuted')}</span>
                <span>{t('prayerWall.loopItems.workers')}</span>
                <span>{t('prayerWall.loopItems.neighbors')}</span>
                <span>{t('prayerWall.loopItems.church')}</span>
                <span>{t('prayerWall.loopItems.israel')}</span>
                <span>{t('prayerWall.loopItems.thanksgiving')}</span>
                <span>{t('prayerWall.loopItems.praise')}</span>
                <span>{t('prayerWall.loopItems.confession')}</span>
                <span>{t('prayerWall.loopItems.revival')}</span>
                <span>{t('prayerWall.loopItems.salvation')}</span>
                <span>{t('prayerWall.loopItems.deliverance')}</span>
                <span>{t('prayerWall.loopItems.unity')}</span>
                <span>{t('prayerWall.loopItems.fasting')}</span>
                <span>{t('prayerWall.loopItems.nation')}</span>
                <span>{t('prayerWall.loopItems.warfare')}</span>
                <span>{t('prayerWall.loopItems.sanctification')}</span>
                <span>{t('prayerWall.loopItems.renewal')}</span>
                <span>{t('prayerWall.loopItems.humility')}</span>
                <span>{t('prayerWall.loopItems.faith')}</span>
                <span>{t('prayerWall.loopItems.love')}</span>
                <span>{t('prayerWall.loopItems.kingdom')}</span>
                <span>{t('prayerWall.loopItems.peace')}</span>
                <span>{t('prayerWall.loopItems.repentance')}</span>
                <span>{t('prayerWall.loopItems.mission')}</span>
                <span>{t('prayerWall.loopItems.all')}</span>
              </TextLoop>
            </m.div>
            <m.div className="wall-subtitle-row" variants={supportBeat}>
              <p className="wall-subtitle">{t('prayerWall.subtitle')}</p>
              <div className="intentions-controls">
                <button
                  type="button"
                  className="intentions-toggle"
                  onClick={() => setIntentionAdvance((step) => step + 1)}
                  aria-label={t('prayerWall.nextIntention')}
                >
                  <SkipForward size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="intentions-toggle intentions-toggle--pause"
                  onClick={() => setLoopPaused((paused) => !paused)}
                  aria-label={loopPaused ? t('prayerWall.resumeIntentions') : t('prayerWall.pauseIntentions')}
                >
                  {loopPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                </button>
              </div>
            </m.div>
          </div>

          <m.div className="wall-votive" variants={candleBeat}>
            <AnimatedCandle size={112} className="wall-candle" />
            <button
              className="btn btn--primary new-request-btn"
              onClick={() => setIsModalOpen(true)}
            >
              <Plus size={18} aria-hidden="true" />
              {t('prayerWall.newRequest')}
            </button>
          </m.div>
        </m.div>

        {status === 'error' && (
          <div className="error-banner" role="alert">
            <span>{t('errors.loading')}</span>
            <button onClick={() => queryClient.invalidateQueries({ queryKey: queryKeys.allPrayerRequests() })}>
              {t('prayerWall.retry')}
            </button>
          </div>
        )}

        <p className="sr-only" role="status">
          {loading ? t('prayerWall.loading') : ''}
        </p>

        <div
          className="wall-filters"
          role="tablist"
          aria-label={t('prayerWall.filtersAria')}
          onKeyDown={handleTabKeyDown}
        >
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              id={`filter-tab-${tab.id}`}
              type="button"
              className={`filter-tab ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => handleFilterChange(tab.id)}
              role="tab"
              aria-selected={statusFilter === tab.id}
              aria-controls="prayer-feed"
              tabIndex={statusFilter === tab.id ? 0 : -1}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="requests-container"
          id="prayer-feed"
          role="tabpanel"
          aria-labelledby={`filter-tab-${statusFilter}`}
          aria-busy={loading || isFetchingNextPage}
        >
          {requests.length === 0 && !loading ? (
            <div className="empty-state">
              <p>{emptyCopy}</p>
              {!isModerationFilter && (
                statusFilter === 'answered' ? (
                  <button
                    type="button"
                    className="btn btn--secondary empty-state__cta"
                    onClick={() => handleFilterChange('open')}
                  >
                    {t('prayerWall.seePending')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary empty-state__cta"
                    onClick={() => setIsModalOpen(true)}
                  >
                    <Plus size={18} aria-hidden="true" />
                    {t('prayerWall.newRequest')}
                  </button>
                )
              )}
            </div>
          ) : (
            <div
              style={{
                height: rowVirtualizer.getTotalSize(),
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const isLoaderRow = virtualRow.index > rows.length - 1;
                const rowItems = rows[virtualRow.index];

                return (
                  <div
                    key={virtualRow.index}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <div
                      className="virtual-row-grid"
                      style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
                    >
                      {isLoaderRow || (!rowItems && loading) ? (
                        !hasNextPage && !isFetchingNextPage && requests.length > 0 && !loading ? (
                          <div className="feed-end-message" style={{ gridColumn: '1 / -1' }}>
                            <span className="feed-end-divider" />
                            <p>{t('feed.allPrayersLoaded')}</p>
                            <span className="feed-end-divider" />
                          </div>
                        ) : (
                          Array.from({ length: columnCount }).map((_, index) => (
                            <PrayerRequestSkeleton key={`skel-${index}`} />
                          ))
                        )
                      ) : (
                        rowItems && rowItems.map((request, itemIndex) => {
                          return (
                            <PrayerRequestCard
                              key={request.id}
                              request={request}
                              onUpdateStatus={handleUpdateStatus}
                              onDelete={handleDelete}
                              index={itemIndex}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sentinel for IntersectionObserver-based infinite scroll */}
          <div
            ref={sentinelRef}
            aria-hidden="true"
            style={{ height: 1, width: '100%' }}
          />

          {/* Loading indicator while fetching next page */}
          {isFetchingNextPage && (
            <div className="loading-more">
              <div className="loading-more-dots">
                <span /><span /><span />
              </div>
              <p>{t('prayerWall.loading')}</p>
            </div>
          )}

        </div>
      </main>

      <NewPrayerRequestForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleNewRequest}
      />
    </div>
  );
};

export default PrayerWallPage;
