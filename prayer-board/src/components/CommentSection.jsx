import React, { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { X } from 'lucide-react';
import { SendIcon } from './ui/animated-state-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { motion as m, AnimatePresence } from 'framer-motion';
import CommentItem from './CommentItem';
import { useComments, useCreateComment, useUpdateComment, useDeleteComment } from '../hooks/useComments';
import { getGuestIdentity, getGuestDisplayName, saveGuestDisplayName } from '../lib/guestIdentity';
import { safeStorage } from '../utils/storage';
import { useToast } from '../hooks/useToast';
import './CommentSection.css';

const CommentSection = ({ requestId, isOpen, onToggle, id, viewerName = '' }) => {
  const { user, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const commentsListRef = useRef(null);
  // Created after mount, once per browser; every later mount reuses the
  // persisted identity. The list waits for it so canEdit is answered correctly.
  const [guestId, setGuestId] = useState('');
  const [guestName, setGuestName] = useState(() => viewerName || getGuestDisplayName());

  useEffect(() => {
    // One storage write after mount, never during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGuestId(getGuestIdentity());
  }, []);

  const { data: comments = [], isLoading: loading } = useComments(
    requestId,
    isOpen && Boolean(guestId),
    guestId
  );

  const createMutation = useCreateComment(requestId, guestId);
  const updateMutation = useUpdateComment(requestId, guestId);
  const deleteMutation = useDeleteComment(requestId, guestId);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    setFocus,
    formState: { isSubmitting, isValid }
  } = useForm({
    defaultValues: { newComment: '' },
    mode: 'onChange'
  });

  const newCommentContent = useWatch({ control, name: 'newComment', defaultValue: '' });

  // Quick comment options
  const quickOptions = [
    { text: t('comments.quick.praying') },
    { text: t('comments.quick.strength') },
    { text: t('comments.quick.not_alone') }
  ];

  // Scroll the comments list itself; never move the page under the reader.
  useEffect(() => {
    const list = commentsListRef.current;
    if (!list || !isOpen) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (typeof list.scrollTo === 'function') {
      list.scrollTo({ top: list.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [comments, isOpen]);

  const handleQuickOption = (optionText) => {
    const currentText = newCommentContent || '';
    const updatedText = currentText ? `${currentText} ${optionText}`.trim() : optionText;
    setValue('newComment', updatedText, { shouldValidate: true, shouldDirty: true });
  };

  const onFormSubmit = async (data) => {
    const text = data.newComment.trim();
    if (!text || text.length > 300) return;

    const sent = await submitComment(text);
    if (sent) {
      reset();
    } else {
      // The words are the costly part: keep them and put the caret back.
      setValue('newComment', text, { shouldValidate: true });
      setFocus('newComment');
    }
  };

  const submitComment = async (text) => {
    const storeKey = `prayer_comments_${requestId}`;
    let userComments = 0;
    try {
      const stored = safeStorage.getItem(storeKey);
      if (stored) userComments = parseInt(stored, 10);
    } catch { /* empty */ }

    if (userComments >= 3) {
      showToast(t('comments.rate_limit'), 'warning');
      return false;
    }

    try {
      // Optimistic update handled in useCreateComment via onMutate
      await createMutation.mutateAsync({
        text,
        authorName: isAuthenticated
          ? (viewerName || user.displayName)
          : (guestName.trim() || t('comments.anonymous_author')),
        isAnonymous: !isAuthenticated
      });

      try {
        safeStorage.setItem(storeKey, (userComments + 1).toString());
      } catch { /* empty */ }

      return true;
    } catch (error) {
      if (error.statusCode === 429) {
        showToast(t('comments.rate_limit'), 'warning');
      } else {
        showToast(t('comments.error_send'), 'error');
      }
      return false;
    }
  };

  const handleEdit = async (commentId, newText) => {
    try {
      await updateMutation.mutateAsync({ commentId, newText });
      return true;
    } catch {
      showToast(t('comments.error_send'), 'error');
      return false;
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await deleteMutation.mutateAsync(commentId);
      showToast(t('comments.deletedLabel', { defaultValue: 'Comment deleted' }), 'success');
    } catch {
      showToast(t('comments.deleteError'), 'error');
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <m.section
            className="comment-section"
            id={id}
            aria-label={t('comments.sectionAria', { count: comments.length })}
            initial={{ opacity: 0, height: 0, overflow: 'hidden' }}
            animate={{ opacity: 1, height: 'auto', overflow: 'visible' }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            <div className="comment-section-header">
              <h2>{t('comments.title', { count: comments.length })}</h2>
              <button className="close-comments" onClick={onToggle} aria-label={t('comments.close')}>
                <X size={18} />
              </button>
            </div>

            <div className="comments-list" ref={commentsListRef}>
              {loading ? (
                <p className="loading-text">{t('comments.loading')}</p>
              ) : comments.length === 0 ? (
                <p className="empty-comments">
                  {t('comments.empty')}
                </p>
              ) : (
                comments.map(comment => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                    canDelete={Boolean(comment.canEdit)}
                    canEdit={Boolean(comment.canEdit)}
                  />
                ))
              )}
            </div>

            <form className="comment-form" onSubmit={handleSubmit(onFormSubmit)}>
              {!isAuthenticated && (
                <>
                  <label htmlFor={`guest-name-${requestId}`} className="sr-only">
                    {t('comments.namePlaceholder')}
                  </label>
                  <input
                    type="text"
                    id={`guest-name-${requestId}`}
                    value={guestName}
                    onChange={(e) => {
                      setGuestName(e.target.value);
                      saveGuestDisplayName(e.target.value);
                    }}
                    placeholder={t('comments.namePlaceholder')}
                    maxLength={50}
                    className="guest-name-input"
                  />
                </>
              )}

              <div className="comment-section__quick-replies">
                {quickOptions.map((option, index) => (
                  <button
                    key={index}
                    type="button"
                    className="comment-section__chip"
                    onClick={() => handleQuickOption(option.text)}
                    disabled={isSubmitting || createMutation.isPending}
                  >
                    {option.text}
                  </button>
                ))}
              </div>

              <div className="comment-section__input-area">
                <div className="comment-input-row">
                  <label htmlFor={`new-comment-${requestId}`} className="sr-only">
                    {t('comments.placeholder')}
                  </label>
                  <textarea
                    id={`new-comment-${requestId}`}
                    {...register('newComment', { required: true, maxLength: 300 })}
                    maxLength={300}
                    placeholder={t('comments.placeholder')}
                    rows={2}
                    disabled={isSubmitting || createMutation.isPending}
                  />
                  <button
                    type="submit"
                    disabled={!newCommentContent?.trim() || isSubmitting || !isValid || createMutation.isPending}
                    className="submit-comment-btn"
                    aria-label={t('comments.send')}
                  >
                    <SendIcon size={18} isSent={createMutation.isPending} />
                  </button>
                </div>
                <div className={`comment-section__char-count ${newCommentContent?.length >= 300 ? 'comment-section__char-count--warning' : ''}`}>
                  {newCommentContent?.length || 0} / 300
                </div>
              </div>
            </form>
          </m.section>
        )}
      </AnimatePresence>
    </>
  );
};

export default CommentSection;
