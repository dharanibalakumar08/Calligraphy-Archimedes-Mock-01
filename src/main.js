import { GAME_CONFIG, LEVELS_MANIFEST, PALETTE } from './config.js';
import { CanvasEngine } from './engine/canvasEngine.js';
import { GameLoop } from './engine/gameLoop.js';
import { GAME_STATES, GameStateManager } from './engine/gameState.js';
import { InputManager } from './engine/inputManager.js';

function drawArchimedesWatermark(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(74, 63, 53, 0.14)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();

  const turns = 3.2;
  const steps = 160;
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const r = 6 + 9.5 * t;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function drawButton(ctx, rect, label, isHovered, isAccent = false) {
  ctx.save();
  ctx.fillStyle = isHovered
    ? isAccent
      ? PALETTE.vermilion
      : PALETTE.inkDark
    : PALETTE.parchmentMid;
  ctx.strokeStyle = isAccent ? PALETTE.vermilion : PALETTE.inkDark;
  ctx.lineWidth = 2;

  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

  ctx.fillStyle = isHovered ? PALETTE.parchmentLight : PALETTE.inkDark;
  ctx.font = '20px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.restore();
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const engine = new CanvasEngine(canvas);
  const input = new InputManager(engine);
  const gameState = new GameStateManager();

  const uiButtons = {
    titleStart: { x: 470, y: 420, w: 340, h: 54 },
    titleLevels: { x: 470, y: 492, w: 340, h: 50 },
    levelCards: LEVELS_MANIFEST.map((_, idx) => ({
      x: 240,
      y: 195 + idx * 82,
      w: 800,
      h: 64,
    })),
    levelBack: { x: 520, y: 625, w: 240, h: 46 },
    pauseResume: { x: 490, y: 310, w: 300, h: 50 },
    pauseRestart: { x: 490, y: 378, w: 300, h: 50 },
    pauseLevels: { x: 490, y: 446, w: 300, h: 50 },
    completeNext: { x: 490, y: 370, w: 300, h: 52 },
    completeLevels: { x: 490, y: 440, w: 300, h: 48 },
  };

  const session = {
    spiralAngle: 0,
    controlAngle: 0,
    temperature: 20,
  };

  function update(dt) {
    session.spiralAngle += dt * 0.35;
    const state = gameState.currentState;
    let cursorPointer = false;

    if (state === GAME_STATES.TITLE) {
      const hoverStart = input.isPointInRect(uiButtons.titleStart);
      const hoverLevels = input.isPointInRect(uiButtons.titleLevels);
      cursorPointer = hoverStart || hoverLevels;

      if (
        input.wasKeyPressed('Enter') ||
        input.wasKeyPressed('Space') ||
        (input.pointer.justPressed && hoverStart)
      ) {
        gameState.startLevel(0);
      } else if (
        input.wasKeyPressed('KeyL') ||
        (input.pointer.justPressed && hoverLevels)
      ) {
        gameState.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
    } else if (state === GAME_STATES.LEVEL_SELECT) {
      const hoverBack = input.isPointInRect(uiButtons.levelBack);
      if (hoverBack) {
        cursorPointer = true;
      }

      if (input.wasKeyPressed('Escape') || (input.pointer.justPressed && hoverBack)) {
        gameState.transitionTo(GAME_STATES.TITLE);
      }

      for (let i = 0; i < uiButtons.levelCards.length; i += 1) {
        const hoverCard = input.isPointInRect(uiButtons.levelCards[i]);
        if (hoverCard) {
          cursorPointer = true;
        }
        if (
          input.wasKeyPressed(`Digit${i + 1}`) ||
          (input.pointer.justPressed && hoverCard)
        ) {
          gameState.startLevel(i);
          break;
        }
      }
    } else if (state === GAME_STATES.PLAYING) {
      if (input.wasKeyPressed('Escape') || input.wasKeyPressed('KeyP')) {
        gameState.togglePause();
      } else if (input.wasKeyPressed('KeyR')) {
        session.controlAngle = 0;
        session.temperature = 20;
      } else {
        const rotateSpeed = 2.4;
        if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) {
          session.controlAngle -= rotateSpeed * dt;
        }
        if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) {
          session.controlAngle += rotateSpeed * dt;
        }
        if (input.pointer.isDown) {
          session.controlAngle += input.pointer.dx * 0.012;
        }
        if (input.pointer.wheelDelta !== 0) {
          session.controlAngle += input.pointer.wheelDelta * 0.18;
        }

        const tempRate = 32;
        if (input.isKeyDown('KeyE') || input.isKeyDown('ArrowUp')) {
          session.temperature = Math.min(80, session.temperature + tempRate * dt);
        }
        if (input.isKeyDown('KeyQ') || input.isKeyDown('ArrowDown')) {
          session.temperature = Math.max(0, session.temperature - tempRate * dt);
        }
      }
    } else if (state === GAME_STATES.PAUSED) {
      const hoverResume = input.isPointInRect(uiButtons.pauseResume);
      const hoverRestart = input.isPointInRect(uiButtons.pauseRestart);
      const hoverLevels = input.isPointInRect(uiButtons.pauseLevels);
      cursorPointer = hoverResume || hoverRestart || hoverLevels;

      if (
        input.wasKeyPressed('Escape') ||
        input.wasKeyPressed('KeyP') ||
        (input.pointer.justPressed && hoverResume)
      ) {
        gameState.togglePause();
      } else if (
        input.wasKeyPressed('KeyR') ||
        (input.pointer.justPressed && hoverRestart)
      ) {
        session.controlAngle = 0;
        session.temperature = 20;
        gameState.restartLevel();
      } else if (
        input.wasKeyPressed('KeyL') ||
        (input.pointer.justPressed && hoverLevels)
      ) {
        gameState.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
    } else if (
      state === GAME_STATES.LEVEL_COMPLETE ||
      state === GAME_STATES.GAME_COMPLETE
    ) {
      const hoverNext = input.isPointInRect(uiButtons.completeNext);
      const hoverLevels = input.isPointInRect(uiButtons.completeLevels);
      cursorPointer = hoverNext || hoverLevels;

      if (
        input.wasKeyPressed('Enter') ||
        input.wasKeyPressed('Space') ||
        (input.pointer.justPressed && hoverNext)
      ) {
        gameState.nextLevel();
      } else if (input.pointer.justPressed && hoverLevels) {
        gameState.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
    }

    canvas.style.cursor = cursorPointer ? 'pointer' : 'default';
    input.consumeFrame();
  }

  function render(_dt, elapsed, fps) {
    engine.beginFrame(PALETTE.parchmentLight);
    const { ctx, logicalWidth: w, logicalHeight: h } = engine;
    const state = gameState.currentState;

    drawArchimedesWatermark(ctx, w / 2, h / 2, session.spiralAngle);

    // Manuscript border
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    if (state === GAME_STATES.TITLE) {
      ctx.fillStyle = PALETTE.inkDark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 58px Georgia, "Times New Roman", serif';
      ctx.fillText(GAME_CONFIG.title, w / 2, 260);

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '22px Georgia, "Times New Roman", serif';
      ctx.fillText(GAME_CONFIG.subtitle, w / 2, 316);

      drawButton(
        ctx,
        uiButtons.titleStart,
        'Begin Manuscript (Enter)',
        input.isPointInRect(uiButtons.titleStart),
        true
      );
      drawButton(
        ctx,
        uiButtons.titleLevels,
        'Select Folio (L)',
        input.isPointInRect(uiButtons.titleLevels),
        false
      );
    } else if (state === GAME_STATES.LEVEL_SELECT) {
      ctx.fillStyle = PALETTE.inkDark;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 40px Georgia, "Times New Roman", serif';
      ctx.fillText('Manuscript Folios', w / 2, 118);

      LEVELS_MANIFEST.forEach((level, idx) => {
        const rect = uiButtons.levelCards[idx];
        const done = gameState.completedLevels.has(level.id) ? ' ✓' : '';
        drawButton(
          ctx,
          rect,
          `Folio ${level.id}: ${level.name}${done}`,
          input.isPointInRect(rect),
          false
        );
      });

      drawButton(
        ctx,
        uiButtons.levelBack,
        'Return to Title (Esc)',
        input.isPointInRect(uiButtons.levelBack),
        false
      );
    } else {
      // PLAYING / PAUSED / COMPLETE base view
      const level = gameState.currentLevel;

      ctx.fillStyle = PALETTE.inkDark;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = 'italic 28px Georgia, "Times New Roman", serif';
      ctx.fillText(`Folio ${level.id} — ${level.name}`, 44, 40);

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillText(
        'Controls: A/D or ←/→ or Drag/Wheel to Rotate · Q/E or ↑/↓ Temperature · R Reset · P/Esc Pause',
        44,
        78
      );

      // Interactive control verification dial
      ctx.save();
      ctx.translate(w / 2, h / 2 + 20);
      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(session.controlAngle);
      ctx.strokeStyle = PALETTE.vermilion;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(84, 0);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '17px Georgia, "Times New Roman", serif';
      ctx.fillText(
        `Rotation: ${(session.controlAngle * (180 / Math.PI)).toFixed(0)}°   |   Temperature: ${session.temperature.toFixed(0)}°C`,
        w / 2,
        h / 2 + 136
      );

      if (state === GAME_STATES.PAUSED) {
        ctx.fillStyle = 'rgba(246, 237, 217, 0.86)';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = PALETTE.inkDark;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'italic 44px Georgia, "Times New Roman", serif';
        ctx.fillText('Manuscript Paused', w / 2, 236);

        drawButton(
          ctx,
          uiButtons.pauseResume,
          'Resume (P / Esc)',
          input.isPointInRect(uiButtons.pauseResume),
          true
        );
        drawButton(
          ctx,
          uiButtons.pauseRestart,
          'Restart Folio (R)',
          input.isPointInRect(uiButtons.pauseRestart),
          false
        );
        drawButton(
          ctx,
          uiButtons.pauseLevels,
          'Select Folio (L)',
          input.isPointInRect(uiButtons.pauseLevels),
          false
        );
      } else if (
        state === GAME_STATES.LEVEL_COMPLETE ||
        state === GAME_STATES.GAME_COMPLETE
      ) {
        ctx.fillStyle = 'rgba(246, 237, 217, 0.9)';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = PALETTE.inkDark;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'italic 44px Georgia, "Times New Roman", serif';
        ctx.fillText(
          state === GAME_STATES.GAME_COMPLETE
            ? 'Grand Cistern Mastered'
            : `Folio ${level.id} Complete`,
          w / 2,
          280
        );

        drawButton(
          ctx,
          uiButtons.completeNext,
          state === GAME_STATES.GAME_COMPLETE ? 'Return to Title' : 'Next Folio (Enter)',
          input.isPointInRect(uiButtons.completeNext),
          true
        );
        drawButton(
          ctx,
          uiButtons.completeLevels,
          'Select Folio',
          input.isPointInRect(uiButtons.completeLevels),
          false
        );
      }
    }

    // Engine status footer
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.font = '13px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(74, 63, 53, 0.7)';
    ctx.fillText(
      `${state} · ${w}×${h} · ${Math.round(fps)} FPS · ${elapsed.toFixed(1)}s`,
      w - 36,
      h - 34
    );
  }

  const loop = new GameLoop({ update, render });
  loop.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
