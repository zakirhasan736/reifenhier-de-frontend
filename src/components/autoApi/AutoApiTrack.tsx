'use client';

import { useEffect } from 'react';
import { trackAutoApi, type AutoApiStep } from '@/libs/autoApi';

/** Records one funnel step when the page opens (renders nothing). */
export default function AutoApiTrack({ step }: { step: AutoApiStep }) {
  useEffect(() => {
    trackAutoApi(step);
  }, [step]);
  return null;
}
