import type { GameState } from './game.js';
import { GRID_SIZE } from './game.js';

export interface TileColor {
  bg: string;
  fg: string;
}

const TILE_COLORS: Record<number, TileColor> = {
  2:    { bg: '#1a2a3f', fg: '#90c8ff' },
  4:    { bg: '#1a3a5c', fg: '#a8d8ff' },
  8:    { bg: '#0e5f8a', fg: '#caf0f8' },
  16:   { bg: '#0096c7', fg: '#e0f7ff' },
  32:   { bg: '#48cae4', fg: '#023e58' },
  64:   { bg: '#1a4a8a', fg: '#7eb8ff' },
  128:  { bg: '#6e44b0', fg: '#e8d5ff' },
  256:  { bg: '#9b59d0', fg: '#f5e6ff' },
  512:  { bg: '#d4a0ff', fg: '#2d0060' },
  1024: { bg: '#f0587a', fg: '#fff0f3' },
  2048: { bg: '#ff4da6', fg: '#ffffff' },
};

const FALLBACK_COLOR: TileColor = { bg: '#10002b', fg: '#f72585' };

export class Renderer {
  private readonly scoreEl: HTMLElement;
  private readonly bestEl:  HTMLElement;
  private readonly gridEl:  HTMLElement;
  private readonly msgEl:   HTMLElement;
  private readonly tileEls: Map<string, HTMLElement> = new Map();
  private prevScore = 0;

  constructor(private readonly container: HTMLElement) {
    this.scoreEl = this.query('[data-score]');
    this.bestEl  = this.query('[data-best]');
    this.gridEl  = this.query('[data-grid]');
    this.msgEl   = this.query('[data-message]');
  }

  render(state: GameState): void {
    this.renderScore(state);
    this.renderBoard(state);
    this.renderMessage(state);
  }

  clearTiles(): void {
    this.tileEls.forEach(el => el.remove());
    this.tileEls.clear();
  }

  // ── Private helpers ──────────────────────────────────────────────

  private renderScore(state: GameState): void {
    if (state.score !== this.prevScore) {
      this.scoreEl.textContent = String(state.score);
      this.scoreEl.classList.remove('score-pop');
      void this.scoreEl.offsetWidth; // force reflow to restart animation
      this.scoreEl.classList.add('score-pop');
      this.prevScore = state.score;
    }
    this.bestEl.textContent = String(state.bestScore);
  }

  private renderBoard(state: GameState): void {
    const presentKeys = new Set<string>();

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (state.board[r][c] !== null) {
          presentKeys.add(`${r}-${c}-${state.board[r][c]}`);
        }
      }
    }

    // Remove stale tiles
    for (const [key, el] of this.tileEls) {
      if (!presentKeys.has(key)) {
        el.style.opacity   = '0';
        el.style.transform = (el.style.transform || '') + ' scale(0.8)';
        setTimeout(() => el.remove(), 150);
        this.tileEls.delete(key);
      }
    }

    // Add new tiles
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const val = state.board[r][c];
        if (val === null) continue;

        const key      = `${r}-${c}-${val}`;
        const isMerged = state.mergedCells.some(([mr, mc]) => mr === r && mc === c);
        const isNew    = state.newCells.some(([nr, nc]) => nr === r && nc === c);

        if (!this.tileEls.has(key)) {
          const tile = this.createTile(val, r, c, isNew, isMerged);
          this.gridEl.appendChild(tile);
          this.tileEls.set(key, tile);
        }
      }
    }
  }

  private createTile(
    val: number,
    row: number,
    col: number,
    isNew: boolean,
    isMerged: boolean,
  ): HTMLElement {
    const colors  = TILE_COLORS[val] ?? FALLBACK_COLOR;
    const tile    = document.createElement('div');
    const fs      = val >= 1000 ? '1.35rem' : val >= 100 ? '1.75rem' : '2.1rem';

    tile.className   = 'tile';
    tile.textContent = String(val);
    tile.style.cssText = [
      'position: absolute',
      'width: calc((100% - 30px) / 4)',
      'height: calc((100% - 30px) / 4)',
      `top: calc(${row} * (100% - 30px) / 4 + ${row} * 10px)`,
      `left: calc(${col} * (100% - 30px) / 4 + ${col} * 10px)`,
      `background: ${colors.bg}`,
      `color: ${colors.fg}`,
      'border-radius: 6px',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      `font-size: ${fs}`,
      'font-weight: 700',
      'transition: top 0.1s ease, left 0.1s ease',
      `z-index: ${isMerged ? 20 : 10}`,
      'border: 1px solid rgba(255,255,255,0.07)',
    ].join('; ');

    if (isNew)    tile.style.animation = 'tileAppear 0.18s ease forwards';
    if (isMerged) tile.style.animation = 'tileMerge 0.22s ease forwards';

    return tile;
  }

  private renderMessage(state: GameState): void {
    if (state.status === 'won') {
      this.msgEl.innerHTML = `
        <div class="msg-content">
          <h2>You Win!</h2>
          <p>You actually reached 2048. Incredible.</p>
          <button data-action="continue">Farm More Glory</button>
          <button data-action="new">New Game</button>
        </div>`;
      this.msgEl.style.display = 'flex';
    } else if (state.status === 'over') {
      this.msgEl.innerHTML = `
        <div class="msg-content">
          <h2>Game Over</h2>
          <p>The tiles have outsmarted you.</p>
          <button data-action="new">Try Again</button>
        </div>`;
      this.msgEl.style.display = 'flex';
    } else {
      this.msgEl.style.display = 'none';
    }
  }

  private query(selector: string): HTMLElement {
    const el = this.container.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Element not found: ${selector}`);
    return el;
  }
}
