import { useEffect, useRef } from 'react';

/* Puts the game's canvas on the page, with the touch buttons over it on a phone or tablet, and runs the game loop while
   the component is mounted. The game's code is fetched after the page has first been drawn (import() below), so a slow
   phone shows this word at once instead of a blank page while some 2 MB arrive. */
export default function GameCanvas() {
  const holder = useRef(null);

  useEffect(() => {
    let isMounted = true;
    let stopEverything = () => {};
    import('../game/index.js').then(({ canvas, mountTouchControls, startGame, stopGame }) => {
      if (!isMounted) return;
      const el = holder.current;
      canvas.className = 'game-canvas';
      canvas.setAttribute('aria-label', "Tiger's Skin game screen");
      el.appendChild(canvas);
      const unmountTouchControls = mountTouchControls();
      startGame();
      stopEverything = () => {
        stopGame();
        unmountTouchControls();
        canvas.remove();
      };
    });
    return () => {
      isMounted = false;
      stopEverything();
    };
  }, []);

  return (
    <div className="game-holder" ref={holder}>
      <p className="game-loading">Loading…</p>
    </div>
  );
}
