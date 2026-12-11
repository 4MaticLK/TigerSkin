import { useEffect, useRef } from 'react';
import { canvas, startGame, stopGame } from '../game/index.js';

/* Puts the game's canvas on the page and runs the game loop while the component is mounted. */
export default function GameCanvas() {
  const holder = useRef(null);

  useEffect(() => {
    const el = holder.current;
    canvas.className = 'game-canvas';
    canvas.setAttribute('aria-label', "Tiger's Skin game screen");
    el.appendChild(canvas);
    startGame();
    return () => {
      stopGame();
      canvas.remove();
    };
  }, []);

  return <div className="game-holder" ref={holder} />;
}
