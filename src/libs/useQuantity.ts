'use client';

import { useSyncExternalStore } from 'react';
import { QUANTITIES, type Quantity } from '@/libs/setPrice';

/** "Price for 1, 2 or 4": one choice for every card on the site, kept in this browser. */
const KEY = 'rx_qty';
const listeners = new Set<() => void>();
let value: Quantity | null = null;

function read(): Quantity {
  if (value) return value;
  let n = 1;
  try {
    n = Number(localStorage.getItem(KEY));
  } catch {
    /* storage blocked */
  }
  value = QUANTITIES.find(q => q === n) ?? 1;
  return value;
}

export function setQuantity(q: Quantity) {
  value = q;
  try {
    localStorage.setItem(KEY, String(q));
  } catch {
    /* storage blocked: the choice holds until the page is closed */
  }
  listeners.forEach(l => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The server always renders 1, so search engines see the price per piece. */
export const useQuantity = (): Quantity => useSyncExternalStore(subscribe, read, () => 1);
