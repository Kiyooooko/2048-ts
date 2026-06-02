import { type Direction, type GameState, applyMove, createInitialState } from './game.js';
import { Renderer } from './renderer.js';
import { loadBestScore, saveBestScore } from './storage.js';

type KeyMap = Record<string, Direction>;

const KEY_MAP: KeyMap = {
  ArrowUp:    'up',
  ArrowDown:  'down',
  ArrowLeft:  'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};

export class App {
  private state!: GameState;
  private readonly renderer: Renderer;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new Renderer(container);
    this.newGame();
    this.bindEvents();
  }

  // Game lifecycle

  private newGame(): void {
    const best = this.state?.bestScore ?? loadBestScore();
    this.state  = createInitialState(best);
    this.renderer.clearTiles();
    this.renderer.render(this.state);
  }

  private applyDirection(dir: Direction): void {
    if (this.state.status === 'over') return;

    const next = applyMove(this.state, dir);
    if (!next.moved) return;

    this.state = next;
    saveBestScore(this.state.bestScore);
    this.renderer.render(this.state);
  }

  // Input binding

  private bindEvents(): void {
    this.bindKeyboard();
    this.bindTouch();
    this.bindButtons();
  }

  private bindKeyboard(): void {
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      const dir = KEY_MAP[e.key];
      if (dir) {
        e.preventDefault();
        this.applyDirection(dir);
      }
    });
  }

  private bindTouch(): void {
    let startX = 0;
    let startY = 0;

    this.container.addEventListener('touchstart', (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      e.preventDefault();
    }, { passive: false });

    this.container.addEventListener('touchmove', (e: TouchEvent) => {
      e.preventDefault();
    }, { passive: false });

    this.container.addEventListener('touchend', (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;

      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.applyDirection(dx > 0 ? 'right' : 'left');
      } else {
        this.applyDirection(dy > 0 ? 'down' : 'up');
      }
    }, { passive: false });
  }

  private bindButtons(): void {
    this.container
      .querySelector('[data-new-game]')
      ?.addEventListener('click', () => this.newGame());

    this.container
      .querySelector('[data-message]')
      ?.addEventListener('click', (e: Event) => {
        const action = (e.target as HTMLElement).dataset['action'];
        if (action === 'new') {
          this.newGame();
        } else if (action === 'continue') {
          this.state = { ...this.state, status: 'playing' };
          this.renderer.render(this.state);
        }
      });
  }
}
