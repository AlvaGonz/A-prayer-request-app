import React, { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { X } from 'lucide-react';
import { SendIcon } from './ui/animated-state-icons';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { motion as m, AnimatePresence } from 'framer-motion';
import CommentItem from './CommentItem';
import { useComments, useCreateComment, useUpdateComment, useDeleteComment } from '../hooks/useComments';
import { getGuestIdentity } from '../lib/guestIdentity';
import { safeStorage } from '../utils/storage';
import { useToast } from '../hooks/useToast';
import './CommentSection.css';

const CommentSection = ({ requestId, isOpen, onToggle, id, viewerName = '' }) => {
  const { user, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const commentsEndRef = useRef(null);
  // Created on mount, before the first comment, and reused by the editor
  // from the persisted identity on every later visit.
  const [guestId] = useState(getGuestIdentity);
  const [guestName, setGuestName] = useState(viewerName);

  const { data: comments = [], isLoading: loading } = useComments(requestId, isOpen, guestId);

  const createMutation = useCreateComment(requestId, guestId);
  const updateMutation = useUpdateComment(requestId, guestId);
  const deleteMutation = useDeleteComment(requestId, guestId);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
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

  // Auto-scroll to bottom when new comments arrive
  useEffect(() => {
    if (commentsEndRef.current && isOpen) {
      commentsEndRef.current.scrollIntoView({ behavior: 'smooth' });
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

    // Clear input immediately for optimal UX during optimistic update
    reset();
    await submitComment(text);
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
    } catch {
      showToast(t('comments.error_send'), 'error');
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm(t('comments.deleteConfirm'))) return;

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
              <h4>{t('comments.title', { count: comments.length })}</h4>
              <button className="close-comments" onClick={onToggle} aria-label={t('comments.close')}>
                <X size={18} />
              </button>
            </div>

            <div className="comments-list">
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
              <div ref={commentsEndRef} />
            </div>

            <form className="comment-form" onSubmit={handleSubmit(onFormSubmit)}>
              {!isAuthenticated && (
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={t('comments.namePlaceholder')}
                  maxLength={50}
                  className="guest-name-input"
                />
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
                  <textarea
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
