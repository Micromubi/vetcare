import React from 'react';
import { useApp } from '../App.jsx';

export default function ReviewBadge({ review }) {
  const { t } = useApp();
  if (!review) return null;
  if (review.status === 'reviewed' && review.reviewer) {
    const r = review.reviewer;
    return (
      <span className="badge ok" title={`${r.credentials || ''} ${r.license ? '· Licence ' + r.license : ''} ${review.reviewedAt ? '· ' + review.reviewedAt : ''}`}>
        ✓ {t('review.reviewed', { name: `${r.name}${r.credentials ? ', ' + r.credentials : ''}` })}
      </span>
    );
  }
  return <span className="badge draft" title={review.note}>⚠ {t('review.draft')}</span>;
}
