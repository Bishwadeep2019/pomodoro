import { memo, useEffect, useState } from 'react';
import { PICTURES } from './pictures/index.js';

/** Longer phrases get smaller letters; the unit is a part of the card's own width. */
const letterSize = (text) => {
  if (text.length <= 16) return 0.145;
  if (text.length <= 32) return 0.125;
  return text.length <= 56 ? 0.1 : 0.085;
};

function Photo({ blob, art }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!blob) return undefined;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  const Picture = PICTURES[art];
  if (Picture) return <Picture />;
  return url && <img src={url} alt="" draggable={false} />;
}

const nameOf = (card) => (card.kind === 'words' ? `Words: ${card.text}` : `Photo: ${card.text || 'no caption'}`);

/** A taped print or a taped phrase. Moves, resizes and tilts through the handlers it is given. */
function Card({ card, box, selected, onPress, onSelect, onKey, onEdit }) {
  const { id, kind, tint, text } = card;
  return (
    <div
      className={`vision-card vision-card--${kind} u-tint-${tint}`}
      data-card={id}
      role="group"
      aria-roledescription="card"
      aria-label={nameOf(card)}
      aria-describedby="vision-keys"
      aria-current={selected || undefined}
      tabIndex={0}
      style={{ '--w': `${box.w}px`, zIndex: card.z, transform: `translate(${box.x}px, ${box.y}px) translate(-50%, -50%) rotate(${box.tilt}deg)` }}
      onPointerDown={(e) => onPress(e, id)}
      onFocus={() => onSelect(id)}
      onKeyDown={(e) => onKey(e, id)}
      onDoubleClick={() => onEdit(id)}
    >
      <span className="vision-card__tape" />
      {kind === 'photo' ? (
        <>
          <div className="vision-card__photo" style={{ aspectRatio: Math.min(1.8, Math.max(0.62, card.ratio)) }}>
            <Photo blob={card.blob} art={card.art} />
          </div>
          <p className="vision-card__caption">{text}</p>
        </>
      ) : (
        <p className="vision-card__words" style={{ '--letters': letterSize(text) }}>
          {text}
        </p>
      )}
    </div>
  );
}

export default memo(Card);
