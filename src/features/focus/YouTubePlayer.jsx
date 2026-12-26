import { useEffect, useRef } from 'react';
import './overlays.scss';

/**
 * Visible YouTube embed (YouTube's terms don't allow hidden audio-only playback).
 * Play / pause / volume are driven through the iframe API's postMessage commands.
 */
export default function YouTubePlayer({ videoId, playing, volume }) {
  const frame = useRef(null);
  const ready = useRef(false);

  const send = (func, args = []) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  };

  const sync = () => {
    send('setVolume', [Math.round(volume * 100)]);
    send(playing ? 'playVideo' : 'pauseVideo');
  };

  // keep the player in step with the timer
  useEffect(() => {
    if (ready.current) sync();
  }, [playing, volume]); // eslint-disable-line react-hooks/exhaustive-deps

  const onLoad = () => {
    ready.current = true;
    // the embed needs a "listening" handshake before it accepts commands; retry a few times
    [300, 1000, 2500].forEach((ms) =>
      setTimeout(() => {
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'pomodoro' }), '*');
        sync();
      }, ms)
    );
  };

  const origin = encodeURIComponent(window.location.origin);
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&playsinline=1&rel=0&origin=${origin}`;

  return (
    <section className="ui-card ui-card--flush music">
      <header className="u-flex u-between u-gap-2 u-px-4 u-py-2">
        <h2 className="u-text-md">Now playing</h2>
        <span className="ui-hint">{playing ? 'with the timer' : 'waits for the timer'}</span>
      </header>
      <div className="music__frame">
        <iframe
          ref={frame}
          key={videoId}
          src={src}
          title="YouTube music player"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          onLoad={onLoad}
        />
      </div>
    </section>
  );
}
