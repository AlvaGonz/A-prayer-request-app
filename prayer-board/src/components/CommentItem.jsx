import React, { useState, memo } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { Trash2, Pencil, X, Check } from 'lucide-react';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import './CommentItem.css';

const CommentItem = ({ comment, onDelete, onEdit, canDelete, canEdit }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('es') ? es : enUS;
  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);

  const timeAgo = formatDistanceToNow(new Date(comment.createdAt), {
    addSuffix: true,
    locale
  });

  const handleSave = async () => {
    if (editBody.trim() && editBody !== comment.body) {
      const saved = await onEdit(comment.id, editBody.trim());
      if (!saved) return;
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditBody(comment.body);
    setIsEditing(false);
  };

  return (
    <div className={`comment-item ${comment.isPending ? 'pending' : ''}`}>
      <div className="comment-header">
        <div className="comment-author">
          {comment.authorId ? (
            <div className="comment-avatar">
              {comment.authorName.charAt(0).toUpperCase()}
            </div>
          ) : null}
          <span className="comment-author-name" title={comment.authorName || undefined}>
            {comment.authorName || t('comments.anonymous_author')}
          </span>
        </div>
        <span className="comment-time">
          {comment.isPending ? (
            <span className="comment-pending-mark" data-testid="pending-indicator"> (sending…)</span>
          ) : (
            <>
              {timeAgo}
              {comment.isEdited && <span className="comment-edited-mark"> (editado)</span>}
            </>
          )}
        </span>
      </div>
      <div className="comment-body-container">
        {isEditing ? (
          <div className="comment-edit-state">
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              maxLength={300}
              aria-label={t('prayerCard.editComment')}
              autoFocus
            />
            <div className="comment-edit-actions">
              <button type="button" onClick={handleCancel} className="comment-cancel-btn" aria-label={t('prayerCard.cancel')}><X size={14} aria-hidden="true" /></button>
              <button type="button" onClick={handleSave} className="comment-save-btn" aria-label={t('prayerCard.save')}><Check size={14} aria-hidden="true" /></button>
            </div>
          </div>
        ) : (
          <p className="comment-body">{comment.body}</p>
        )}
      </div>

      <div className="comment-actions">
        {canEdit && !comment.isPending && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="comment-edit-btn"
            aria-label={t('prayerCard.editComment')}
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
        )}
        {canDelete && !comment.isPending && !isEditing && (
          <AlertDialog.Root>
            <AlertDialog.Trigger asChild>
              <button
                className="comment-delete-btn"
                aria-label={t('comments.deleteAria')}
              >
                <Trash2 size={14} />
              </button>
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="alert-dialog-overlay" />
              <AlertDialog.Content className="alert-dialog-content">
                <AlertDialog.Title className="alert-dialog-title">
                  {t('comments.deleteConfirm')}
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
                      onClick={() => onDelete(comment.id)}
                    >
                      {t('comments.delete')}
                    </button>
                  </AlertDialog.Action>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        )}
      </div>
    </div>
  );
};

export default memo(CommentItem);
