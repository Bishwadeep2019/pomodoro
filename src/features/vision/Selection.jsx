import { useRef, useState } from 'react';
import Icon from '../../ui/Icon.jsx';
import Tints from './Tints.jsx';

const BAR = { height: 52, gap: 24, edge: 8 };

const FrontIcon = () => (
  <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 9.5h10v10H5z" className="solid" />
    <path d="M9 6.5V4.5h10.5V15H18" />
  </svg>
);

/** The frame around the chosen card. It has the resize and tilt handles; keys do the same work. */
export function Frame({ id, box, onHandle }) {
  return (
    <div
      className="vision-frame"
      aria-hidden="true"
      style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px) translate(-50%, -50%) rotate(${box.tilt}deg)` }}
    >
      <span className="vision-frame__handle vision-frame__handle--tilt" title="Tilt" onPointerDown={(e) => onHandle(e, id, 'tilt')}>
        <Icon name="rotate" />
      </span>
      <span className="vision-frame__handle vision-frame__handle--resize" title="Resize" onPointerDown={(e) => onHandle(e, id, 'resize')}>
        <Icon name="resize" />
      </span>
    </div>
  );
}

/** Small bar next to the chosen card. One Tab stop; the arrow keys move inside it. */
export function Toolbar({ card, box, boardWidth, boardHeight, onEdit, onTint, onFront, onDelete, onClose }) {
  const bar = useRef(null);
  const [tinting, setTinting] = useState(false);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const buttons = [...bar.current.querySelectorAll('button')];
    const next = buttons.indexOf(document.activeElement) + (e.key === 'ArrowRight' ? 1 : -1);
    buttons[(next + buttons.length) % buttons.length].focus();
  };

  // above the card when there is room, else below it, and never off the board
  const half = (Math.abs(Math.sin((box.tilt * Math.PI) / 180)) * box.w + Math.abs(Math.cos((box.tilt * Math.PI) / 180)) * box.h) / 2;
  const above = box.y - half - BAR.gap - BAR.height;
  const below = Math.min(box.y + half + BAR.gap, boardHeight - BAR.height - BAR.edge);
  const barWidth = tinting ? 328 : 204;
  const left = Math.min(Math.max(box.x - barWidth / 2, BAR.edge), boardWidth - barWidth - BAR.edge);

  return (
    <div
      ref={bar}
      className="vision-bar"
      role="toolbar"
      aria-label="Card tools"
      style={{ width: barWidth, transform: `translate(${left}px, ${above >= BAR.edge ? above : below}px)` }}
      onKeyDown={onKeyDown}
    >
      {tinting ? (
        <>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" aria-label="Back to the tools" autoFocus onClick={() => setTinting(false)}>
            <Icon name="left" />
          </button>
          <Tints value={card.tint} onChange={onTint} />
        </>
      ) : (
        <>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" title="Edit" aria-label={card.kind === 'words' ? 'Edit the words' : 'Edit the caption'} onClick={onEdit}>
            <Icon name="edit" />
          </button>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" title="Colour" aria-label="Change the colour" onClick={() => setTinting(true)}>
            <Icon name="brush" />
          </button>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" title="Bring to front" aria-label="Bring to front" onClick={onFront}>
            <FrontIcon />
          </button>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" title="Delete" aria-label="Delete the card" onClick={onDelete}>
            <Icon name="trash" />
          </button>
        </>
      )}
    </div>
  );
}
