import React, { memo } from 'react';
import RequestDisplay from './RequestDisplay';
import { useAuth } from '../context/AuthContext';

// Wall adapter: the only thing the wall decides is what its viewer may do.
const PrayerRequestCard = ({ request, onUpdateStatus, onDelete, index = 0 }) => {
  const { user, isAuthenticated } = useAuth();

  const isAuthor = isAuthenticated && request.author === user?.id;
  const isAdmin = isAuthenticated && user?.role === 'admin';

  return (
    <RequestDisplay
      request={request}
      index={index}
      onUpdateStatus={onUpdateStatus}
      onDelete={onDelete}
      capabilities={{
        canPray: true,
        canComment: true,
        canMarkAnswered: isAuthor,
        canShare: isAuthor || isAdmin,
        canModerate: isAdmin,
        viewerName: user?.displayName,
      }}
    />
  );
};

export default memo(PrayerRequestCard);
