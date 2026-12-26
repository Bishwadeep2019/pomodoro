import { useEffect, useRef, useState } from 'react';
import { VISION_EVENT, loadBoard, saveChanges } from '../../lib/visionStore.js';
import { SAMPLES } from './samples.js';

export const MAX_CARDS = 60;

let counter = 0;
const newId = () => `v${Date.now().toString(36)}-${String((counter += 1)).padStart(4, '0')}`;
const top = (cards) => Math.max(0, ...cards.map((c) => c.z)) + 1;

function reason(error) {
  if (error?.name === 'QuotaExceededError') return 'This device is out of space, so the last change was not saved.';
  return 'The board can’t be saved in this browser. Changes will be lost when you close it.';
}

/** The cards and every change to them. `cards` is null until they are read from the device. */
export function useVision(notify) {
  const [cards, setCards] = useState(null);
  const latest = useRef([]);
  const say = useRef(notify);
  say.current = notify;

  useEffect(() => {
    let here = true;
    const show = (list) => {
      latest.current = list;
      if (here) setCards(list);
    };
    loadBoard(SAMPLES).then(show, (error) => {
      show(SAMPLES);
      if (here) say.current(reason(error));
    });
    const onOutside = (e) => show(e.detail === 'cleared' ? [] : latest.current.filter((c) => !c.sample));
    window.addEventListener(VISION_EVENT, onOutside);
    return () => {
      here = false;
      window.removeEventListener(VISION_EVENT, onOutside);
    };
  }, []);

  const apply = (next) => {
    const before = latest.current;
    latest.current = next;
    setCards(next);
    saveChanges(before, next).catch((error) => say.current(reason(error)));
  };

  return {
    cards,
    /** Adds a card on top and returns its id, or null when the board is full. */
    add: (fields) => {
      const list = latest.current;
      if (list.length >= MAX_CARDS) return null;
      const card = { id: newId(), text: '', tint: 'butter', tilt: Math.round(Math.random() * 8 - 4), z: top(list), ...fields };
      apply([...list, card]);
      return card.id;
    },
    /** Changes one card. `places` pins cards where they are shown, so none moves on its own later. */
    update: (id, fields, mode, places) =>
      apply(
        latest.current.map((c) => {
          const pinned = c[mode] || !places.has(c.id) ? c : { ...c, [mode]: places.get(c.id) };
          return c.id === id ? { ...pinned, ...fields } : pinned;
        })
      ),
    raise: (id) => apply(latest.current.map((c) => (c.id === id ? { ...c, z: top(latest.current) } : c))),
    remove: (id) => apply(latest.current.filter((c) => c.id !== id)),
    clearSamples: () => apply(latest.current.filter((c) => !c.sample)),
    restore: (card, index) => apply([...latest.current.slice(0, index), card, ...latest.current.slice(index)]),
  };
}
