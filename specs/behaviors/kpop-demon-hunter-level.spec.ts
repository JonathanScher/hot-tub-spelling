// @vitest-environment happy-dom
/**
 * Executable Behavioral Specification: KPop Demon Hunter Level
 * Covers Play Hub Carousel integration, Rumi stage theming, 5 demon head variants,
 * sword-slash/sparkle pop VFX, procedural K-pop SFX, and SRS mastery compatibility.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { soundEngine } from '../../js/audio.js';
import { speechEngine } from '../../js/speech.js';
import { setMockAuthUser, resetMockFirebase } from '../mocks/firebase-mock.js';
import { clearMemoryStorage, loadWords } from '../../js/srs.js';

const rawHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
const sanitizedHtml = rawHtml.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, '');

describe('KPop Demon Hunter Level (Executable Specification)', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    clearMemoryStorage();
    localStorage.clear();
    resetMockFirebase();

    vi.spyOn(soundEngine, 'unlockAudio').mockResolvedValue(undefined);
    vi.spyOn(soundEngine, 'playLevelSelectBathtub').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playLevelSelectChest').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playLevelSelectKpop').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playDemonBanishPop').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playDemonWrongBuzz').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playStartHarpGlissando').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playWordComplete').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playWaterSplash').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCatWakeMeow').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playUiTap').mockImplementation(() => {});
    vi.spyOn(speechEngine, 'unlockSpeech').mockResolvedValue(undefined);
    vi.spyOn(speechEngine, 'speakWord').mockResolvedValue(true as any);
    vi.spyOn(speechEngine, 'prefetchWords').mockImplementation(() => {});

    document.documentElement.innerHTML = sanitizedHtml;
    await import('../../js/app.js');
    document.dispatchEvent(new Event('DOMContentLoaded'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('integrates #card-level-kpop into the Play Hub carousel, persists selection, and plays KPop foley', async () => {
    // GIVEN an authenticated Play Hub session
    setMockAuthUser({ email: 'scher.jonathan@gmail.com', displayName: 'Zoé' });
    await Promise.resolve();

    const appShell = document.getElementById('app-shell') as HTMLElement;
    const cardKpop = document.getElementById('card-level-kpop') as HTMLButtonElement;
    const cardBathtub = document.getElementById('card-level-bathtub') as HTMLButtonElement;
    const rumiBg = document.querySelector('.bg-kpop-illustration') as HTMLImageElement;

    expect(cardKpop).not.toBeNull();
    expect(cardKpop.getAttribute('data-level')).toBe('kpop');
    expect(cardKpop.getAttribute('aria-label')).toBe('KPop Demon Hunter');
    expect(cardKpop.classList.contains('pos-left')).toBe(true);
    expect(rumiBg).not.toBeNull();
    expect(rumiBg.getAttribute('src')).toBe('assets/bg-kpop-rumi.jpg');

    // WHEN selecting the KPop Demon Hunter card on the carousel
    cardKpop.click();
    await Promise.resolve();

    // THEN it moves to center stage, updates shell theme & storage, and plays KPop select foley
    expect(cardKpop.classList.contains('is-selected')).toBe(true);
    expect(cardKpop.classList.contains('pos-center')).toBe(true);
    expect(cardKpop.getAttribute('aria-checked')).toBe('true');
    expect(cardBathtub.classList.contains('is-selected')).toBe(false);
    expect(localStorage.getItem('hottub_selected_level_v1')).toBe('kpop');
    expect(appShell.getAttribute('data-selected-level')).toBe('kpop');
    expect(soundEngine.playLevelSelectKpop).toHaveBeenCalledTimes(1);
  });

  it('spawns 5-7 demon head buttons across all 5 variants instead of soap bubbles when launched', async () => {
    // GIVEN KPop Demon Hunter is selected on the Play Hub
    setMockAuthUser({ email: 'scher.jonathan@gmail.com', displayName: 'Zoé' });
    await Promise.resolve();

    const cardKpop = document.getElementById('card-level-kpop') as HTMLButtonElement;
    const btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
    const bubbleStage = document.getElementById('bubble-stage') as HTMLElement;
    const appShell = document.getElementById('app-shell') as HTMLElement;

    cardKpop.click();
    await Promise.resolve();

    // WHEN clicking Play ("Jouer")
    btnPlay.click();
    await vi.advanceTimersByTimeAsync(500);

    // THEN Rumi's stage is active and 5-7 demon head buttons are rendered in the stage
    expect(appShell.getAttribute('data-selected-level')).toBe('kpop');
    // @ts-ignore
    const game = window.__gameInstance;
    expect(game.running).toBe(true);
    expect(game.levelTheme).toBe('kpop');

    const demonButtons = Array.from(bubbleStage.querySelectorAll('.soap-bubble.is-demon-head'));
    expect(demonButtons.length).toBeGreaterThanOrEqual(5);
    expect(demonButtons.length).toBeLessThanOrEqual(7);

    const variants = new Set(demonButtons.map((btn) => btn.getAttribute('data-demon-variant')));
    expect(variants).toEqual(new Set(['1', '2', '3', '4', '5']));

    demonButtons.forEach((btn) => {
      const charEl = btn.querySelector('.bubble-char') as HTMLElement;
      expect(charEl).not.toBeNull();
      expect(charEl.textContent?.length).toBe(1);
      expect(charEl.textContent).toBe(charEl.textContent?.toLowerCase());
    });
  });

  it('plays KPop banish SFX, spawns slash/sparkle VFX, and handles wrong demon taps cleanly', async () => {
    // GIVEN a running KPop Demon Hunter session
    setMockAuthUser({ email: 'scher.jonathan@gmail.com', displayName: 'Zoé' });
    await Promise.resolve();

    const cardKpop = document.getElementById('card-level-kpop') as HTMLButtonElement;
    const btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
    const bubbleStage = document.getElementById('bubble-stage') as HTMLElement;
    const slotsContainer = document.getElementById('word-slots') as HTMLElement;

    cardKpop.click();
    await Promise.resolve();
    btnPlay.click();
    await vi.advanceTimersByTimeAsync(500);

    // @ts-ignore
    const game = window.__gameInstance;
    const targetChar = game.targetChars[game.currentIndex];
    const wordsBefore = loadWords().length;
    expect(wordsBefore).toBeGreaterThan(0);

    // Ensure at least one wrong and one matching demon head exist
    const wrongDemon = game.bubbles.find((b: any) => b.char !== targetChar && b.state === 'floating');
    expect(wrongDemon).toBeDefined();

    // WHEN tapping a wrong demon head
    game._handleBubbleTap(wrongDemon);

    // THEN wrong buzz plays, demon fizzles, and current slot shakes
    expect(soundEngine.playDemonWrongBuzz).toHaveBeenCalledTimes(1);
    expect(wrongDemon.el.classList.contains('is-wrong-fizzle')).toBe(true);
    const activeSlot = slotsContainer.querySelector('.letter-slot.is-current') as HTMLElement;
    expect(activeSlot.classList.contains('slot-gentle-shake')).toBe(true);

    // Spawn/find a matching demon head for the target character
    let matchingDemon = game.bubbles.find((b: any) => b.char === targetChar && b.state === 'floating');
    if (!matchingDemon) {
      for (let i = 0; i < 6 && !matchingDemon; i++) {
        game._spawnBubble();
        matchingDemon = game.bubbles.find((b: any) => b.char === targetChar && b.state === 'floating');
      }
    }
    expect(matchingDemon).toBeDefined();

    // WHEN tapping the matching demon head
    game._handleBubbleTap(matchingDemon);

    // THEN banish pop SFX plays, KPop sword-slash & sparkle particles spawn, and slot index advances
    expect(soundEngine.playDemonBanishPop).toHaveBeenCalledWith(0);
    expect(bubbleStage.querySelectorAll('.kpop-slash-streak').length).toBe(1);
    expect(bubbleStage.querySelectorAll('.kpop-spark-particle').length).toBe(8);
    expect(game.currentIndex).toBe(1);
  });
});
