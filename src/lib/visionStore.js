/**
 * The vision board on this device: IndexedDB `pomodoro-vision`.
 * cards: one record per card · photos: card id → image Blob · meta: whether the samples were given.
 */
const NAME = 'pomodoro-vision';
const STORES = ['cards', 'photos', 'meta'];
/** Fired on window when the board changes from outside the page. detail: 'cleared' | 'samples-removed' */
export const VISION_EVENT = 'pomodoro-vision';

let opening = null;

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('cards', { keyPath: 'id' });
      request.result.createObjectStore('photos');
      request.result.createObjectStore('meta');
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const forget = () => {
        opening = null;
      };
      db.onclose = forget;
      db.onversionchange = () => {
        db.close();
        forget();
      };
      resolve(db);
    };
  }).catch((error) => {
    opening = null; // the next call may try again
    throw error;
  });
  return opening;
}

/** Runs `work(stores)` in one transaction and resolves once everything in it is on disk. */
async function write(work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES, 'readwrite');
    const [cards, photos, meta] = STORES.map((name) => tx.objectStore(name));
    let result;
    work({ cards, photos, meta }, (value) => {
      result = value;
    });
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error ?? new Error('The board could not be saved'));
  });
}

const read = (request, then) => {
  request.onsuccess = () => then(request.result);
};
const withoutBlob = ({ blob, ...card }) => card;

/** Every card, photos attached as `blob`. The very first call puts `samples` on the board. */
export function loadBoard(samples) {
  return write(({ cards, photos, meta }, done) => {
    read(meta.get('seeded'), (seeded) => {
      if (!seeded) {
        samples.forEach((card) => cards.put(card));
        meta.put(true, 'seeded');
      }
      read(cards.getAll(), (list) => {
        read(photos.getAllKeys(), (keys) => {
          read(photos.getAll(), (blobs) => {
            const byId = new Map(keys.map((key, i) => [key, blobs[i]]));
            done(list.map((card) => ({ ...card, blob: byId.get(card.id) })));
          });
        });
      });
    });
  });
}

/** Saves only what differs between two lists of cards. A photo is written once, when its card is new. */
export function saveChanges(before, after) {
  const old = new Map(before.map((card) => [card.id, card]));
  const kept = new Set(after.map((card) => card.id));
  return write(({ cards, photos }) => {
    after.forEach((card) => {
      if (old.get(card.id) === card) return;
      cards.put(withoutBlob(card));
      if (card.blob && !old.has(card.id)) photos.put(card.blob, card.id);
    });
    before.forEach((card) => {
      if (kept.has(card.id)) return;
      cards.delete(card.id);
      photos.delete(card.id);
    });
  });
}

const tell = (detail) => window.dispatchEvent(new CustomEvent(VISION_EVENT, { detail }));
// Nothing to do when storage is blocked: then nothing was ever stored.
const quietly = (promise) => promise.catch(() => {});

/** Empties the board. The samples do not come back. */
export function clearVision() {
  tell('cleared');
  quietly(
    write(({ cards, photos, meta }) => {
      cards.clear();
      photos.clear();
      meta.put(true, 'seeded');
    })
  );
}

/** Takes the sample cards off the board, also when it was never opened. */
export function removeVisionSamples() {
  tell('samples-removed');
  quietly(
    write(({ cards, meta }) => {
      meta.put(true, 'seeded');
      read(cards.getAll(), (list) => list.filter((card) => card.sample).forEach((card) => cards.delete(card.id)));
    })
  );
}
