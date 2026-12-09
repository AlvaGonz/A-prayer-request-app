import React, { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { Flame, CheckCircle2, Trash2, Archive, ChevronsDown, User, RotateCcw, EyeOff } from 'lucide-react';
import { motion as m, AnimatePresence } from 'framer-motion';
import RipplePrayedButton from './RipplePrayedButton';
import RippleShareButton from './RippleShareButton';
import RippleCommentButton from './RippleCommentButton';
import RippleMarkAnsweredButton from './RippleMarkAnsweredButton';
import CommentSection from './CommentSection';
import PrayerDetailModal from './PrayerDetailModal';
import Celebration from './ui/Celebration';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useToast } from '../hooks/useToast';
import { useMarkAnswered } from '../hooks/usePrayerRequests';
import { useCommentCount } from '../hooks/useComments';
import { usePrayerResponse } from '../hooks/usePrayerResponse';
import './PrayerRequestCard.css';

const TEXT_CLAMP_THRESHOLD = 200;

/**
 * One request display for every surface.
 * capabilities: { canPray, canComment, canMarkAnswered, canShare, canModerate, viewerName }
 * Surfaces differ only in capabilities and the prayer transport.
 */
const RequestDisplay = ({
  request,
  capabilities,
  prayTransport,
  onUpdateStatus,
  onDelete,
  index = 0,
  initialCommentsOpen = false,
}) => {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const locale = i18n.language.startsWith('es') ? es : enUS;
  const markAnsweredMutation = useMarkAnswered();
  const {
    canPray,
    canComment,
    canMarkAnswered,
    canShare,
    canModerate,
    viewerName,
  } = capabilities;

  const [showComments, setShowComments] = useState(initialCommentsOpen);
  const commentCount = useCommentCount(request.id, request.commentCount || 0);
  // One response for the whole display: footer and modal controls share it.
  const prayerResponse = usePrayerResponse({
    requestId: request.id,
    initialCount: request.prayedCount,
    transport: prayTransport,
  });
  const [showTestimonyForm, setShowTestimonyForm] = useState(false);
  const [testimonyText, setTestimonyText] = useState('');
  const [celebrate, setCelebrate] = useState(false);
  const [isSuccessState, setIsSuccessState] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [moderationAction, setModerationAction] = useState(null);

  const isAnswered = request.status === 'answered';

  const timeAgo = formatDistanceToNow(new Date(request.createdAt), {
    addSuffix: true,
    locale
  });

  const handleStatusUpdate = (newStatus) => {
    if (onUpdateStatus) {
      onUpdateStatus(request.id, newStatus);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(request.id);
    }
  };

  const handleMarkAnswered = () => {
    setShowTestimonyForm(true);
  };

  const handleSaveTestimony = () => {
    markAnsweredMutation.mutate(
      { requestId: request.id, testimony: testimonyText || null },
      {
        onSuccess: () => {
          setCelebrate(true);
          setIsSuccessState(true);

          // Show celebration/success for 2 seconds before closing
          setTimeout(() => {
            setShowTestimonyForm(false);
            setTestimonyText('');
            setCelebrate(false);
            setIsSuccessState(false);
          }, 2500);
        },
        onError: (err) => {
          console.error('Mark answered failed:', err);
          showToast(t('prayerCard.answeredError'), 'error');
        }
      }
    );
  };

  const handleCancelTestimony = () => {
    setShowTestimonyForm(false);
    setTestimonyText('');
  };

  return (
    <article
      data-index={index}
      className={`prayer-card ${isAnswered ? 'answered' : ''}`}
      aria-labelledby={`prayer-author-${request.id}`}
    >
      <header className="prayer-card-header">
        <div className="prayer-card-author">
          {request.isAnonymous ? (
            <>
              <div className="author-avatar anonymous" aria-hidden="true">
                <User size={18} strokeWidth={2.5} className="user-icon" />
              </div>
              <span id={`prayer-author-${request.id}`} className="author-name">{t('prayerCard.anonymous')}</span>
            </>
          ) : (
            <>
              <div className="author-avatar" aria-hidden="true">
                {request.authorName.charAt(0).toUpperCase()}
              </div>
              <span id={`prayer-author-${request.id}`} className="author-name" title={request.authorName}>{request.authorName}</span>
            </>
          )}
        </div>

        <div className="prayer-card-meta">
          {isAnswered && (
            <span className="status-badge answered" aria-label={t('prayerCard.answered')}>
              <CheckCircle2 size={14} aria-hidden="true" />
              {t('prayerCard.answered')}
            </span>
          )}
          <time className="time-ago" dateTime={request.createdAt}>
            {timeAgo}
          </time>
        </div>
      </header>

      <div className="prayer-card-body">
        <p className={`prayer-text ${request.body.length > TEXT_CLAMP_THRESHOLD ? 'clamped' : ''}`}>
          {request.body}
        </p>
        {request.body.length > TEXT_CLAMP_THRESHOLD && (
          <button
            className="read-more-btn"
            onClick={() => setIsModalOpen(true)}
          >
            <span>{t('prayerCard.tapToRead')}</span>
            <ChevronsDown
              size={16}
              strokeWidth={2.5}
              className="read-more-icon"
            />
          </button>
        )}
      </div>

      {/* Testimony display for answered prayers */}
      <AnimatePresence>
        {isAnswered && request.testimony && (
          <m.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className={`prayer-card__testimony-text ${request.testimony.length > TEXT_CLAMP_THRESHOLD ? 'clamped-container' : ''}`}
          >
            <strong><Flame size={16} strokeWidth={2.5} /> {t('prayerCard.testimony')}</strong>
            <p className={`prayer-text ${request.testimony.length > TEXT_CLAMP_THRESHOLD ? 'clamped' : ''}`}>
              {request.testimony}
            </p>
            {request.testimony.length > TEXT_CLAMP_THRESHOLD && (
              <button
                className="read-more-btn"
                onClick={() => setIsModalOpen(true)}
              >
                <span>{t('prayerCard.tapToRead')}</span>
                <ChevronsDown
                  size={16}
                  strokeWidth={2.5}
                  className="read-more-icon"
                />
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>

      {/* Inline testimony form */}
      <AnimatePresence>
        {canMarkAnswered && showTestimonyForm && (
          <m.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="prayer-card__testimony-form"
          >
            {isSuccessState ? (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="testimony-success-message"
              >
                <CheckCircle2 size={24} color="var(--color-accent)" aria-hidden="true" />
                <p>{t('prayerCard.answeredSuccess') || 'Praise God! Testimony saved.'}</p>
                <Celebration isVisible={celebrate} />
              </m.div>
            ) : (
              <>
                <label htmlFor="testimony-text" className="sr-only">{t('prayerCard.testimony')}</label>
                <textarea
                  id="testimony-text"
                  className="prayer-card__testimony-textarea"
                  placeholder={t('prayerCard.testimonyPlaceholder')}
                  value={testimonyText}
                  onChange={(e) => setTestimonyText(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  disabled={markAnsweredMutation.isPending}
                />
                <div className="prayer-card__testimony-actions">
                  <button
                    data-testid="save-testimony-btn"
                    className="action-btn mark-answered"
                    onClick={handleSaveTestimony}
                    disabled={markAnsweredMutation.isPending}
                  >
                    {markAnsweredMutation.isPending ? (
                      <m.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
                        <CheckCircle2 size={16} />
                      </m.div>
                    ) : t('prayerCard.save')}
                  </button>
                  <button
                    className="action-btn"
                    onClick={handleCancelTestimony}
                    disabled={markAnsweredMutation.isPending}
                  >
                    {t('prayerCard.cancel')}
                  </button>
                </div>
              </>
            )}
          </m.div>
        )}
      </AnimatePresence>

      <footer className="prayer-card-footer">
        <div className="prayer-card-actions-left">
          {canPray && <RipplePrayedButton response={prayerResponse} />}

          {canComment && (
            <RippleCommentButton
              commentCount={commentCount}
              isOpen={showComments}
              onClick={() => setShowComments(!showComments)}
            />
          )}

          {canShare && <RippleShareButton requestId={request.id} />}

          {canMarkAnswered && !isAnswered && !showTestimonyForm && (
            <RippleMarkAnsweredButton
              onClick={handleMarkAnswered}
            />
          )}
        </div>

        {canModerate && (
          <div className="prayer-card-actions" role="group" aria-label={t('prayerCard.moderationGroup')}>
            {request.status !== 'hidden' && (
              <button
                className="action-btn hide"
                onClick={() => setModerationAction('hidden')}
                aria-label={t('prayerCard.hide')}
              >
                <EyeOff size={18} aria-hidden="true" />
              </button>
            )}

            {request.status !== 'archived' && (
              <button
                className="action-btn archive"
                onClick={() => setModerationAction('archived')}
                aria-label={t('prayerCard.archive')}
              >
                <Archive size={16} aria-hidden="true" />
              </button>
            )}

            {(request.status === 'hidden' || request.status === 'archived') && (
              <button
                className="action-btn restore"
                onClick={() => handleStatusUpdate(request.answeredAt ? 'answered' : 'open')}
                aria-label={t('prayerCard.restore')}
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            )}

            <AlertDialog.Root
              open={Boolean(moderationAction)}
              onOpenChange={(open) => { if (!open) setModerationAction(null); }}
            >
              <AlertDialog.Portal>
                <AlertDialog.Overlay className="alert-dialog-overlay" />
                <AlertDialog.Content className="alert-dialog-content">
                  <AlertDialog.Title className="alert-dialog-title">
                    {moderationAction === 'hidden'
                      ? t('prayerCard.hideConfirm')
                      : t('prayerCard.archiveConfirm')}
                  </AlertDialog.Title>
                  <AlertDialog.Description className="alert-dialog-description">
                    {t('prayerCard.moderationWarning')}
                  </AlertDialog.Description>
                  <div className="alert-dialog-actions">
                    <AlertDialog.Cancel asChild>
                      <button className="action-btn action-btn--text">
                        {t('prayerCard.cancel')}
                      </button>
                    </AlertDialog.Cancel>
                    <AlertDialog.Action asChild>
                      <button
                        className="action-btn action-btn--text"
                        onClick={() => { if (moderationAction) handleStatusUpdate(moderationAction); }}
                      >
                        {t('prayerCard.confirm')}
                      </button>
                    </AlertDialog.Action>
                  </div>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>

            <AlertDialog.Root>
              <AlertDialog.Trigger asChild>
                <button
                  className="action-btn delete"
                  aria-label={t('prayerCard.delete')}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </AlertDialog.Trigger>
              <AlertDialog.Portal>
                <AlertDialog.Overlay className="alert-dialog-overlay" asChild>
                  <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                </AlertDialog.Overlay>
                <AlertDialog.Content asChild>
                  <m.div
                    initial={{ scale: 0.95, opacity: 0, y: '-50%', x: '-50%' }}
                    animate={{ scale: 1, opacity: 1, y: '-50%', x: '-50%' }}
                    exit={{ scale: 0.95, opacity: 0, y: '-50%', x: '-50%' }}
                    className="alert-dialog-content"
                  >
                    <AlertDialog.Title className="alert-dialog-title">
                      {t('prayerCard.deleteConfirm')}
                    </AlertDialog.Title>
                    <AlertDialog.Description className="alert-dialog-description">
                      {t('prayerCard.deleteWarning')}
                    </AlertDialog.Description>
                    <div className="alert-dialog-actions">
                      <AlertDialog.Cancel asChild>
                        <button className="action-btn action-btn--text">
                          {t('prayerCard.cancel')}
                        </button>
                      </AlertDialog.Cancel>
                      <AlertDialog.Action asChild>
                        <button
                          className="action-btn action-btn--text delete"
                          onClick={handleDelete}
                        >
                          {t('prayerCard.delete')}
                        </button>
                      </AlertDialog.Action>
                    </div>
                  </m.div>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>
          </div>
        )}
      </footer>

      {canComment && (
        <CommentSection
          requestId={request.id}
          viewerName={viewerName}
          isOpen={showComments}
          onToggle={() => setShowComments(!showComments)}
          id={`comments-${request.id}`}
        />
      )}

      <PrayerDetailModal
        isOpen={isModalOpen}
        onOpenChange={setIsModalOpen}
        request={request}
        timeAgo={timeAgo}
        isAnswered={isAnswered}
      >
        {canPray && <RipplePrayedButton response={prayerResponse} />}
        {canComment && (
          <RippleCommentButton
            commentCount={commentCount}
            isOpen={showComments}
            onClick={() => {
              setIsModalOpen(false);
              setShowComments(true);
            }}
          />
        )}
        {canShare && <RippleShareButton requestId={request.id} />}
      </PrayerDetailModal>
    </article>
  );
};

export default RequestDisplay;
