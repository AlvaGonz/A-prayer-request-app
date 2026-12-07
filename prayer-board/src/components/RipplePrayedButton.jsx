import React, { useState } from 'react';
import { HeartIcon } from './ui/animated-state-icons';
import { useTranslation } from 'react-i18next';
import { usePrayerResponse } from '../hooks/usePrayerResponse';
import { useToast } from '../hooks/useToast';
import Sparkles from './Sparkles';
import { RippleButton } from './ui/RippleButton';
import './RipplePrayedButton.css';

/**
 * RipplePrayedButton - prayer control with ripple effect and heart animation.
 * Adapter over usePrayerResponse; it only renders and reports the outcome.
 * Surfaces pass their transport: the wall's request API or a share token.
 */
const RipplePrayedButton = ({ requestId, initialCount, transport }) => {
  const { count, hasPrayed, isPending, togglePray } = usePrayerResponse({
    requestId,
    initialCount,
    transport,
  });
  const [showSparkles, setShowSparkles] = useState(false);
  const { t } = useTranslation();
  const { showToast } = useToast();

  const handlePray = async () => {
    if (isPending) return;

    const wasPrayed = hasPrayed;

    try {
      const result = await togglePray();

      if (!wasPrayed) {
        showToast(result.message || t('notifications.prayed'), 'success');
        setShowSparkles(true);
      }
    } catch (error) {
      if (error.statusCode === 429) {
        showToast(t('auth.errors.rateLimit'), 'warning');
      } else {
        showToast(error.message || t('errors.pray'), 'error');
      }
    }
  };

  return (
    <div className="ripple-prayed-button-container">
      <RippleButton
        onClick={handlePray}
        disabled={isPending}
        className={`ripple-prayed-button ${hasPrayed ? 'prayed' : ''} ${isPending ? 'loading' : ''}`}
        aria-label={hasPrayed ? t('prayerCard.youPrayedAria') : t('prayerCard.prayAria')}
        rippleColor="rgba(221, 179, 104, 0.4)"
      >
        <HeartIcon
          size={22}
          className={`prayed-icon ${hasPrayed ? 'animate' : ''}`}
          isFilled={hasPrayed}
        />
        <span className="prayed-count">{count}</span>
        <Sparkles isTriggered={showSparkles} onComplete={() => setShowSparkles(false)} />
      </RippleButton>
    </div>
  );
};

export default RipplePrayedButton;
