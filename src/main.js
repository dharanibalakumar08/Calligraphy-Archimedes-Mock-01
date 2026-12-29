import { SoundEngine } from './audio/soundEngine.js';
import { GAME_CONFIG, LEVELS_MANIFEST, PALETTE } from './config.js';
import { CanvasEngine } from './engine/canvasEngine.js';
import { GameLoop } from './engine/gameLoop.js';
import { GAME_STATES, GameStateManager } from './engine/gameState.js';
import { InputManager } from './engine/inputManager.js';
import { ProgressionSystem } from './engine/progressionSystem.js';
import { getLevelConfig, loadLevelIntoWorld } from './levels/levelLoader.js';
import { InkHazardSystem } from './physics/inkHazardSystem.js';
import { PumpInteractionSystem } from './physics/pumpInteraction.js';
import { ThermalSystem } from './physics/thermalSystem.js';
import { WaterPhysicsSystem } from './physics/waterSystem.js';
import {
  drawCalligraphyButton,
  drawCalligraphyText,
  drawInkDivider,
  drawWaxSeal,
} from './render/calligraphyRenderer.js';
import { drawInkHazards } from './render/inkHazardRenderer.js';
import { ParchmentRenderer } from './render/parchmentRenderer.js';
import { drawArchimedesScrew } from './render/screwRenderer.js';
import { drawThermalGauge, drawThermalZones } from './render/thermalRenderer.js';
import { drawWaterSystem } from './render/waterRenderer.js';

function drawArchimedesWatermark(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(74, 63, 53, 0.11)';
  ctx.lineWidth = 2.4;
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

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const srStatus = document.getElementById('sr-status');
  const engine = new CanvasEngine(canvas);
  const input = new InputManager(engine);
  const gameState = new GameStateManager();
  const progression = new ProgressionSystem();
  const sound = new SoundEngine();
  const parchment = new ParchmentRenderer(engine.logicalWidth, engine.logicalHeight);
  const waterSystem = new WaterPhysicsSystem();
  const pumpInteraction = new PumpInteractionSystem();
  const thermalSystem = new ThermalSystem();
  const inkHazardSystem = new InkHazardSystem();

  const uiButtons = {
    titleStart: { x: 470, y: 392, w: 340, h: 52 },
    titleLevels: { x: 470, y: 458, w: 340, h: 46 },
    titleTutorial: { x: 470, y: 516, w: 164, h: 44 },
    titleSettings: { x: 646, y: 516, w: 164, h: 44 },
    levelCards: LEVELS_MANIFEST.map((_, idx) => ({
      x: 240,
      y: 195 + idx * 82,
      w: 800,
      h: 64,
    })),
    levelBack: { x: 520, y: 625, w: 240, h: 46 },
    settingsMute: { x: 470, y: 290, w: 340, h: 52 },
    settingsReset: { x: 470, y: 364, w: 340, h: 52 },
    settingsBack: { x: 520, y: 462, w: 240, h: 46 },
    hudPause: { x: 760, y: 42, w: 86, h: 32 },
    hudRestart: { x: 856, y: 42, w: 86, h: 32 },
    hudMute: { x: 952, y: 42, w: 80, h: 32 },
    pauseResume: { x: 490, y: 310, w: 300, h: 50 },
    pauseRestart: { x: 490, y: 378, w: 300, h: 50 },
    pauseLevels: { x: 490, y: 446, w: 300, h: 50 },
    completeNext: { x: 490, y: 370, w: 300, h: 52 },
    completeLevels: { x: 490, y: 440, w: 300, h: 48 },
  };

  const session = {
    spiralAngle: 0,
    levelElapsed: 0,
    screws: [],
    annotations: [],
    instruction: '',
  };

  function selectScrew(targetScrew) {
    for (const s of session.screws) {
      s.selected = s === targetScrew;
    }
  }

  function loadCurrentLevel() {
    const config = getLevelConfig(gameState.currentLevelIndex);
    const loaded = loadLevelIntoWorld(config, {
      waterSystem,
      thermalSystem,
      inkHazardSystem,
    });
    session.levelElapsed = 0;
    session.screws = loaded.screws;
    session.annotations = loaded.annotations;
    session.instruction = loaded.instruction;
  }

  gameState.onChange((nextState, prevState, level) => {
    if (nextState === GAME_STATES.PLAYING && prevState !== GAME_STATES.PAUSED) {
      loadCurrentLevel();
    }
    if (srStatus) {
      srStatus.textContent =
        nextState === GAME_STATES.PLAYING
          ? `Playing Folio ${level.id}: ${level.name}`
          : `State: ${nextState}`;
    }
  });

  function update(dt) {
    session.spiralAngle += dt * 0.35;
    const state = gameState.currentState;
    let cursorPointer = false;

    if (input.wasKeyPressed('KeyM')) {
      sound.toggleMute();
    }

    if (state === GAME_STATES.TITLE) {
      const hoverStart = input.isPointInRect(uiButtons.titleStart);
      const hoverLevels = input.isPointInRect(uiButtons.titleLevels);
      const hoverTutorial = input.isPointInRect(uiButtons.titleTutorial);
      const hoverSettings = input.isPointInRect(uiButtons.titleSettings);
      cursorPointer = hoverStart || hoverLevels || hoverTutorial || hoverSettings;

      if (
        input.wasKeyPressed('Enter') ||
        input.wasKeyPressed('Space') ||
        (input.pointer.justPressed && hoverStart)
      ) {
        sound.playClick();
        gameState.startLevel(Math.min(progression.unlockedCount - 1, LEVELS_MANIFEST.length - 1));
      } else if (
        input.wasKeyPressed('KeyL') ||
        (input.pointer.justPressed && hoverLevels)
      ) {
        sound.playClick();
        gameState.transitionTo(GAME_STATES.LEVEL_SELECT);
      } else if (
        input.wasKeyPressed('KeyT') ||
        (input.pointer.justPressed && hoverTutorial)
      ) {
        sound.playClick();
        gameState.transitionTo(GAME_STATES.TUTORIAL);
      } else if (
        input.wasKeyPressed('KeyS') ||
        (input.pointer.justPressed && hoverSettings)
      ) {
        sound.playClick();
        gameState.transitionTo(GAME_STATES.SETTINGS);
      }
    } else if (state === GAME_STATES.TUTORIAL) {
      const hoverBack = input.isPointInRect(uiButtons.levelBack);
      cursorPointer = hoverBack;
      if (
        input.wasKeyPressed('Escape') ||
        input.wasKeyPressed('Enter') ||
        (input.pointer.justPressed && hoverBack)
      ) {
        sound.playClick();
        gameState.transitionTo(GAME_STATES.TITLE);
      }
    } else if (state === GAME_STATES.SETTINGS) {
      const hoverMute = input.isPointInRect(uiButtons.settingsMute);
      const hoverReset = input.isPointInRect(uiButtons.settingsReset);
      const hoverBack = input.isPointInRect(uiButtons.settingsBack);
      cursorPointer = hoverMute || hoverReset || hoverBack;

      if (input.pointer.justPressed && hoverMute) {
        sound.toggleMute();
        sound.playClick();
      } else if (input.pointer.justPressed && hoverReset) {
        progression.resetProgress();
        sound.playClick();
      } else if (
        input.wasKeyPressed('Escape') ||
        (input.pointer.justPressed && hoverBack)
      ) {
        sound.playClick();
        gameState.transitionTo(GAME_STATES.TITLE);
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
        const unlocked = progression.isUnlocked(i);
        const hoverCard = unlocked && input.isPointInRect(uiButtons.levelCards[i]);
        if (hoverCard) {
          cursorPointer = true;
        }
        if (
          unlocked &&
          (input.wasKeyPressed(`Digit${i + 1}`) ||
            (input.pointer.justPressed && hoverCard))
        ) {
          gameState.startLevel(i);
          break;
        }
      }
    } else if (state === GAME_STATES.PLAYING) {
      const hoverPause = input.isPointInRect(uiButtons.hudPause);
      const hoverRestart = input.isPointInRect(uiButtons.hudRestart);
      const hoverMute = input.isPointInRect(uiButtons.hudMute);
      if (hoverPause || hoverRestart || hoverMute) {
        cursorPointer = true;
      }

      if (
        input.wasKeyPressed('Escape') ||
        input.wasKeyPressed('KeyP') ||
        (input.pointer.justPressed && hoverPause)
      ) {
        sound.playClick();
        gameState.togglePause();
      } else if (
        input.wasKeyPressed('KeyR') ||
        (input.pointer.justPressed && hoverRestart)
      ) {
        sound.playClick();
        loadCurrentLevel();
      } else if (input.pointer.justPressed && hoverMute) {
        sound.toggleMute();
        sound.playClick();
      } else {
        // Click to select screw or toggle a manual water gate
        if (input.pointer.justPressed) {
          let handled = false;
          for (const screw of session.screws) {
            if (screw.containsPoint(input.pointer.x, input.pointer.y)) {
              selectScrew(screw);
              handled = true;
              break;
            }
          }
          if (!handled) {
            waterSystem.toggleGateAt(input.pointer.x, input.pointer.y);
          }
        }

        // Tab to cycle screws
        if (input.wasKeyPressed('Tab') && session.screws.length > 1) {
          const idx = session.screws.findIndex((s) => s.selected);
          selectScrew(session.screws[(idx + 1) % session.screws.length]);
        }

        const activeScrew = session.screws.find((s) => s.selected) ?? session.screws[0];
        if (activeScrew) {
          let spinDir = 0;
          if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) {
            spinDir += 1;
          }
          if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) {
            spinDir -= 1;
          }
          activeScrew.applySpinInput(spinDir, dt);

          if (input.pointer.isDown) {
            activeScrew.nudgeSpin(input.pointer.dx * 0.025);
          }
          if (input.pointer.wheelDelta !== 0) {
            activeScrew.nudgeSpin(input.pointer.wheelDelta * 0.35);
          }

          if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) {
            activeScrew.tilt(-0.75 * dt);
          }
          if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) {
            activeScrew.tilt(0.75 * dt);
          }
        }

        if (input.isKeyDown('KeyE')) {
          thermalSystem.adjustTemperature(32 * dt);
        }
        if (input.isKeyDown('KeyQ')) {
          thermalSystem.adjustTemperature(-32 * dt);
        }

        for (const screw of session.screws) {
          screw.update(dt);
        }
        session.levelElapsed += dt;
        thermalSystem.update(dt, waterSystem);
        pumpInteraction.update(dt, waterSystem, session.screws);
        const prevBlotted = inkHazardSystem.contaminatedCount;
        const prevCollected = waterSystem.reservoirs.reduce(
          (sum, r) => sum + (r.type === 'cistern' ? r.collectedCount : 0),
          0
        );
        waterSystem.update(dt);
        inkHazardSystem.update(dt, waterSystem);
        const nextCollected = waterSystem.reservoirs.reduce(
          (sum, r) => sum + (r.type === 'cistern' ? r.collectedCount : 0),
          0
        );
        if (nextCollected > prevCollected) {
          sound.playWaterDrop();
        }
        if (inkHazardSystem.contaminatedCount > prevBlotted) {
          sound.playBlot();
        }

        const failReason = inkHazardSystem.checkFailure(waterSystem);
        if (failReason) {
          sound.playFail();
          gameState.failLevel(failReason);
        } else if (pumpInteraction.isLevelComplete(waterSystem)) {
          sound.playVictory();
          progression.recordCompletion(gameState.currentLevel.id, {
            timeSeconds: session.levelElapsed,
            blotted: inkHazardSystem.contaminatedCount,
          });
          gameState.completeLevel();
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
        loadCurrentLevel();
        gameState.restartLevel();
      } else if (
        input.wasKeyPressed('KeyL') ||
        (input.pointer.justPressed && hoverLevels)
      ) {
        gameState.transitionTo(GAME_STATES.LEVEL_SELECT);
      }
    } else if (state === GAME_STATES.LEVEL_FAILED) {
      const hoverRetry = input.isPointInRect(uiButtons.completeNext);
      const hoverLevels = input.isPointInRect(uiButtons.completeLevels);
      cursorPointer = hoverRetry || hoverLevels;

      if (
        input.wasKeyPressed('Enter') ||
        input.wasKeyPressed('Space') ||
        input.wasKeyPressed('KeyR') ||
        (input.pointer.justPressed && hoverRetry)
      ) {
        gameState.restartLevel();
      } else if (input.pointer.justPressed && hoverLevels) {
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
    engine.beginFrame();
    const { ctx, logicalWidth: w, logicalHeight: h } = engine;
    const state = gameState.currentState;

    parchment.drawBackground(ctx);
    drawArchimedesWatermark(ctx, w / 2, h / 2, session.spiralAngle);
    parchment.drawManuscriptFrame(ctx);

    if (state === GAME_STATES.TITLE) {
      drawWaxSeal(ctx, w / 2, 168, 28, 'A');
      drawCalligraphyText(ctx, GAME_CONFIG.title, w / 2, 260, {
        font: 'italic 58px Georgia, "Times New Roman", serif',
      });
      drawInkDivider(ctx, w / 2, 304, 240);
      drawCalligraphyText(ctx, GAME_CONFIG.subtitle, w / 2, 342, {
        font: '22px Georgia, "Times New Roman", serif',
        color: PALETTE.inkSoft,
      });

      drawCalligraphyButton(
        ctx,
        uiButtons.titleStart,
        progression.unlockedCount > 1
          ? `Continue Folio ${progression.unlockedCount} (Enter)`
          : 'Begin Manuscript (Enter)',
        input.isPointInRect(uiButtons.titleStart),
        true
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.titleLevels,
        'Select Folio (L)',
        input.isPointInRect(uiButtons.titleLevels),
        false
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.titleTutorial,
        'Tutorial (T)',
        input.isPointInRect(uiButtons.titleTutorial),
        false
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.titleSettings,
        'Settings (S)',
        input.isPointInRect(uiButtons.titleSettings),
        false
      );
    } else if (state === GAME_STATES.TUTORIAL) {
      drawCalligraphyText(ctx, 'Apprentice Guide', w / 2, 108, {
        font: 'italic 42px Georgia, "Times New Roman", serif',
      });
      drawInkDivider(ctx, w / 2, 146, 220);

      const tips = [
        '1. Rotate the Archimedes Screw: Hold D / → (or drag right / scroll) to lift water clockwise; A / ← to reverse.',
        '2. Align & Switch Pumps: Click any screw or press Tab to select it. Hold W / S or ↑ / ↓ to tilt its angle.',
        '3. Thermal Calligraphy: Hold E to warm & expand water for buoyant, higher arcs; hold Q to cool & contract.',
        '4. Blotting-Ink Spills: Time your lifts past patrolling ink blots. If too many parcels blot, press R to retry.',
        '5. Seal All Five Folios: Fill every Upper Cistern to its target count to unlock the next Folio and earn 3 Seals.',
      ];
      ctx.fillStyle = PALETTE.inkDark;
      ctx.font = '19px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      tips.forEach((line, idx) => {
        ctx.fillText(line, 130, 220 + idx * 68);
      });

      drawCalligraphyButton(
        ctx,
        uiButtons.levelBack,
        'Return to Title (Esc)',
        input.isPointInRect(uiButtons.levelBack),
        true
      );
    } else if (state === GAME_STATES.SETTINGS) {
      drawCalligraphyText(ctx, 'Studio Settings', w / 2, 130, {
        font: 'italic 42px Georgia, "Times New Roman", serif',
      });
      drawInkDivider(ctx, w / 2, 172, 200);

      drawCalligraphyButton(
        ctx,
        uiButtons.settingsMute,
        sound.muted ? 'Audio: Muted (Click / M)' : 'Audio: Enabled (Click / M)',
        input.isPointInRect(uiButtons.settingsMute),
        false
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.settingsReset,
        'Reset Saved Campaign Progress',
        input.isPointInRect(uiButtons.settingsReset),
        true
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.settingsBack,
        'Return to Title (Esc)',
        input.isPointInRect(uiButtons.settingsBack),
        false
      );
    } else if (state === GAME_STATES.LEVEL_SELECT) {
      drawCalligraphyText(ctx, 'Manuscript Folios', w / 2, 108, {
        font: 'italic 42px Georgia, "Times New Roman", serif',
      });
      drawInkDivider(ctx, w / 2, 146, 220);

      LEVELS_MANIFEST.forEach((level, idx) => {
        const rect = uiButtons.levelCards[idx];
        const unlocked = progression.isUnlocked(idx);
        const rec = progression.getRecord(level.id);
        const statusText = !unlocked
          ? ' [Locked]'
          : rec
            ? ` · ${'★'.repeat(rec.seals)}${'☆'.repeat(3 - rec.seals)} · ${rec.score} pts`
            : ' · Unlocked';
        drawCalligraphyButton(
          ctx,
          rect,
          `Folio ${level.id}: ${level.name}${statusText}`,
          unlocked && input.isPointInRect(rect),
          false
        );
      });

      drawCalligraphyButton(
        ctx,
        uiButtons.levelBack,
        'Return to Title (Esc)',
        input.isPointInRect(uiButtons.levelBack),
        false
      );
    } else {
      const level = gameState.currentLevel;

      drawCalligraphyText(ctx, `Folio ${level.id} — ${level.name}`, 48, 46, {
        font: 'italic 28px Georgia, "Times New Roman", serif',
        align: 'left',
        baseline: 'top',
      });

      ctx.fillStyle = PALETTE.inkSoft;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '15px Georgia, "Times New Roman", serif';
      ctx.fillText(
        session.instruction || 'D/→ or Drag/Wheel: Lift Water · R: Reset · P/Esc: Pause',
        48,
        82
      );

      // Manuscript margin annotations
      ctx.save();
      ctx.fillStyle = 'rgba(74, 63, 53, 0.72)';
      ctx.font = 'italic 15px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const note of session.annotations) {
        ctx.fillText(note.text, note.x, note.y);
      }
      ctx.restore();

      drawThermalZones(ctx, thermalSystem);
      const thermalPreview = thermalSystem.enabled
        ? {
            gravityScale: thermalSystem.getGravityScale(),
            liftScale: thermalSystem.getLiftScale(),
          }
        : null;
      for (const screw of session.screws) {
        drawArchimedesScrew(ctx, screw, thermalPreview);
      }
      drawWaterSystem(ctx, waterSystem);
      drawInkHazards(ctx, inkHazardSystem);
      drawThermalGauge(ctx, thermalSystem);

      // Compact in-game HUD buttons
      drawCalligraphyButton(
        ctx,
        uiButtons.hudPause,
        'Pause',
        input.isPointInRect(uiButtons.hudPause),
        false
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.hudRestart,
        'Reset',
        input.isPointInRect(uiButtons.hudRestart),
        false
      );
      drawCalligraphyButton(
        ctx,
        uiButtons.hudMute,
        sound.muted ? 'Muted' : 'Sound',
        input.isPointInRect(uiButtons.hudMute),
        false
      );

      if (state === GAME_STATES.PAUSED) {
        ctx.fillStyle = 'rgba(246, 237, 217, 0.86)';
        ctx.fillRect(0, 0, w, h);
        parchment.drawManuscriptFrame(ctx);

        drawCalligraphyText(ctx, 'Manuscript Paused', w / 2, 224, {
          font: 'italic 44px Georgia, "Times New Roman", serif',
        });
        drawInkDivider(ctx, w / 2, 266, 180);

        drawCalligraphyButton(
          ctx,
          uiButtons.pauseResume,
          'Resume (P / Esc)',
          input.isPointInRect(uiButtons.pauseResume),
          true
        );
        drawCalligraphyButton(
          ctx,
          uiButtons.pauseRestart,
          'Restart Folio (R)',
          input.isPointInRect(uiButtons.pauseRestart),
          false
        );
        drawCalligraphyButton(
          ctx,
          uiButtons.pauseLevels,
          'Select Folio (L)',
          input.isPointInRect(uiButtons.pauseLevels),
          false
        );
      } else if (state === GAME_STATES.LEVEL_FAILED) {
        ctx.fillStyle = 'rgba(246, 237, 217, 0.9)';
        ctx.fillRect(0, 0, w, h);
        parchment.drawManuscriptFrame(ctx);

        drawCalligraphyText(ctx, 'Folio Blotted', w / 2, 236, {
          font: 'italic 46px Georgia, "Times New Roman", serif',
          color: PALETTE.vermilion,
        });
        drawInkDivider(ctx, w / 2, 280, 190);
        drawCalligraphyText(
          ctx,
          gameState.failReason || 'Too many water parcels were lost to ink spills.',
          w / 2,
          324,
          {
            font: '19px Georgia, "Times New Roman", serif',
            color: PALETTE.inkSoft,
          }
        );

        drawCalligraphyButton(
          ctx,
          uiButtons.completeNext,
          'Retry Folio (R / Enter)',
          input.isPointInRect(uiButtons.completeNext),
          true
        );
        drawCalligraphyButton(
          ctx,
          uiButtons.completeLevels,
          'Select Folio',
          input.isPointInRect(uiButtons.completeLevels),
          false
        );
      } else if (
        state === GAME_STATES.LEVEL_COMPLETE ||
        state === GAME_STATES.GAME_COMPLETE
      ) {
        ctx.fillStyle = 'rgba(246, 237, 217, 0.9)';
        ctx.fillRect(0, 0, w, h);
        parchment.drawManuscriptFrame(ctx);

        drawWaxSeal(ctx, w / 2, 180, 26, `${level.id}`);
        drawCalligraphyText(
          ctx,
          state === GAME_STATES.GAME_COMPLETE
            ? 'Grand Cistern Mastered!'
            : `Folio ${level.id} Sealed`,
          w / 2,
          248,
          { font: 'italic 44px Georgia, "Times New Roman", serif' }
        );
        drawInkDivider(ctx, w / 2, 286, 210);

        const summary = progression.lastSummary;
        if (summary) {
          drawCalligraphyText(
            ctx,
            `${'★'.repeat(summary.seals)}${'☆'.repeat(3 - summary.seals)}   ·   Score: ${summary.score}   ·   Time: ${summary.timeSeconds}s`,
            w / 2,
            326,
            {
              font: '20px Georgia, "Times New Roman", serif',
              color: PALETTE.inkSoft,
            }
          );
          if (state === GAME_STATES.GAME_COMPLETE) {
            drawCalligraphyText(
              ctx,
              `Campaign Total: ${progression.getTotalScore()} pts (${progression.getTotalSeals()}/15 Seals)`,
              w / 2,
              354,
              {
                font: 'italic 18px Georgia, "Times New Roman", serif',
                color: PALETTE.vermilion,
              }
            );
          }
        }

        drawCalligraphyButton(
          ctx,
          uiButtons.completeNext,
          state === GAME_STATES.GAME_COMPLETE ? 'Return to Title' : 'Next Folio (Enter)',
          input.isPointInRect(uiButtons.completeNext),
          true
        );
        drawCalligraphyButton(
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
      w - 40,
      h - 36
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
