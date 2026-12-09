import React, { useState } from 'react';
import { Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePrayerResponse } from '../hooks/usePrayerResponse';
import { useToast } from '../hooks/useToast';
import Sparkles from './Sparkles';
import { RippleButton } from './ui/RippleButton';
import './RipplePrayedButton.css';

const PrayedControl = ({ count, hasPrayed, isPending, togglePray }) => {
  const [showSparkles, setShowSparkles] = useState(false);
  const { t } = useTranslation();
  const { showToast } = useToast();

  const handlePray = async () => {
    if (isPending) return;

    const wasPrayed = hasPrayed;

    // Celebrate with the optimistic count, not after the network settles.
    if (!wasPrayed) setShowSparkles(true);

    try {
      const result = await togglePray();

      if (!wasPrayed) {
        showToast(result.message || t('notifications.prayed'), 'success');
      }
    } catch (error) {
      if (!wasPrayed) setShowSparkles(false);
      console.error('Prayer response failed:', error);
      if (error.statusCode === 429) {
        showToast(t('auth.errors.rateLimit'), 'warning');
      } else {
        showToast(t('errors.pray'), 'error');
      }
    }
  };

  return (
    <div className="ripple-prayed-button-container">
      <RippleButton
        onClick={handlePray}
        aria-disabled={isPending}
        aria-busy={isPending}
        className={`ripple-prayed-button ${hasPrayed ? 'prayed' : ''} ${isPending ? 'loading' : ''}`}
        aria-label={hasPrayed ? t('prayerCard.youPrayedAria', { count }) : t('prayerCard.prayAria', { count })}
        aria-pressed={hasPrayed}
        rippleColor="rgba(221, 179, 104, 0.35)"
      >
        <Flame
          size={18}
          strokeWidth={2}
          className={`prayed-icon ${hasPrayed ? 'is-lit' : ''}`}
          aria-hidden="true"
        />
        <span className="prayed-count">{count}</span>
        <Sparkles isTriggered={showSparkles} onComplete={() => setShowSparkles(false)} />
      </RippleButton>
    </div>
  );
};

const HookedPrayedButton = ({ requestId, initialCount, transport }) => {
  const response = usePrayerResponse({ requestId, initialCount, transport });
  return <PrayedControl {...response} />;
};

/**
 * RipplePrayedButton - prayer control: the wall's flame, lit when this viewer prays.
 * Adapter over usePrayerResponse; it only renders and reports the outcome.
 * Surfaces pass their transport: the wall's request API or a share token.
 * A display that owns the response passes it so every control shares one count.
 */
const RipplePrayedButton = ({ response, ...props }) =>
  response ? <PrayedControl {...response} /> : <HookedPrayedButton {...props} />;

export default RipplePrayedButton;
