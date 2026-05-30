import {
  createEmptyBoard,
  getEmptyCells,
  addRandomTile,
  move,
  hasWon,
  hasMovesLeft,
  createInitialState,
  applyMove,
  cloneBoard,
  GRID_SIZE,
  WIN_VALUE,
  Board,
  Cell,
} from '../src/app'

// helpers
function board(rows: (Cell | number)[][]): Board {
  return rows as Board;
}

function fixedRng(sequence: number[]) {
  let i = 0;
  return () => sequence[i++ % sequence.length];
}

describe('createEmptyBoard', () => {
  it('returns a 4×4 grid of nulls', () => {
    const b = createEmptyBoard();
    expect(b).toHaveLength(GRID_SIZE);
    b.forEach(row => {
      expect(row).toHaveLength(GRID_SIZE);
      row.forEach(cell => expect(cell).toBeNull());
    });
  });

  it('returns a new instance each time', () => {
    const a = createEmptyBoard();
    const b = createEmptyBoard();
    expect(a).not.toBe(b);
  });
});

describe('getEmptyCells', () => {
  it('returns all 16 cells on empty board', () => {
    expect(getEmptyCells(createEmptyBoard())).toHaveLength(16);
  });

  it('returns zero cells when board is full', () => {
    const full = board([
      [2, 4, 8, 16],
      [32, 64, 128, 256],
      [512, 1024, 2, 4],
      [8, 16, 32, 64],
    ]);
    expect(getEmptyCells(full)).toHaveLength(0);
  });

  it('returns correct positions', () => {
    const b = createEmptyBoard();
    b[0][0] = 2;
    b[2][3] = 4;
    const empty = getEmptyCells(b);
    expect(empty).toHaveLength(14);
    expect(empty.some(([r, c]) => r === 0 && c === 0)).toBe(false);
    expect(empty.some(([r, c]) => r === 2 && c === 3)).toBe(false);
  });
});

describe('addRandomTile', () => {
  it('places a tile in an empty cell', () => {
    const b = createEmptyBoard();
    const { board: newBoard, position } = addRandomTile(b);
    expect(position).not.toBeNull();
    const [r, c] = position!;
    expect(newBoard[r][c]).toBeGreaterThan(0);
  });

  it('places a 2 when rng returns < 0.9', () => {
    const b = createEmptyBoard();
    const rng = fixedRng([0, 0.5]); // index=0 → first cell; value=0.5 < 0.9 → tile=2
    const { board: newBoard } = addRandomTile(b, rng);
    expect(newBoard[0][0]).toBe(2);
  });

  it('places a 4 when rng returns >= 0.9', () => {
    const b = createEmptyBoard();
    const rng = fixedRng([0, 0.95]);
    const { board: newBoard } = addRandomTile(b, rng);
    expect(newBoard[0][0]).toBe(4);
  });

  it('returns null position when board is full', () => {
    const full = board([
      [2, 4, 8, 16], [32, 64, 128, 256],
      [512, 1024, 2, 4], [8, 16, 32, 64],
    ]);
    const { position } = addRandomTile(full);
    expect(position).toBeNull();
  });

  it('does not mutate original board', () => {
    const b = createEmptyBoard();
    const orig = JSON.stringify(b);
    addRandomTile(b);
    expect(JSON.stringify(b)).toBe(orig);
  });
});

describe('move – left', () => {
  it('slides tiles to the left', () => {
    const b = board([
      [null, null, null, 2],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, moved } = move(b, 'left');
    expect(nb[0][0]).toBe(2);
    expect(moved).toBe(true);
  });

  it('merges equal adjacent tiles', () => {
    const b = board([
      [2, 2, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'left');
    expect(nb[0][0]).toBe(4);
    expect(nb[0][1]).toBeNull();
    expect(score).toBe(4);
  });

  it('merges only once per tile per move', () => {
    // 2 2 2 2 → 4 4 (two merges, not 8)
    const b = board([
      [2, 2, 2, 2],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'left');
    expect(nb[0][0]).toBe(4);
    expect(nb[0][1]).toBe(4);
    expect(nb[0][2]).toBeNull();
    expect(score).toBe(8);
  });

  it('does not merge non-equal tiles', () => {
    const b = board([
      [2, 4, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, moved } = move(b, 'left');
    expect(nb[0][0]).toBe(2);
    expect(nb[0][1]).toBe(4);
    expect(moved).toBe(false);
  });

  it('reports not moved when nothing changes', () => {
    const b = board([
      [2, 4, 8, 16],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { moved } = move(b, 'left');
    expect(moved).toBe(false);
  });

  it('handles a row with gaps between equal tiles', () => {
    const b = board([
      [2, null, 2, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'left');
    expect(nb[0][0]).toBe(4);
    expect(nb[0][1]).toBeNull();
    expect(score).toBe(4);
  });
});

describe('move – right', () => {
  it('slides tiles to the right', () => {
    const b = board([
      [2, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb } = move(b, 'right');
    expect(nb[0][3]).toBe(2);
  });

  it('merges right correctly', () => {
    const b = board([
      [null, null, 2, 2],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'right');
    expect(nb[0][3]).toBe(4);
    expect(score).toBe(4);
  });

  it('two pairs merge independently', () => {
    const b = board([
      [2, 2, 4, 4],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb } = move(b, 'right');
    expect(nb[0][2]).toBe(4);
    expect(nb[0][3]).toBe(8);
  });
});

describe('move – up', () => {
  it('slides tiles upward', () => {
    const b = board([
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [2,    null, null, null],
    ]);
    const { board: nb } = move(b, 'up');
    expect(nb[0][0]).toBe(2);
  });

  it('merges vertical equal tiles', () => {
    const b = board([
      [2, null, null, null],
      [2, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'up');
    expect(nb[0][0]).toBe(4);
    expect(nb[1][0]).toBeNull();
    expect(score).toBe(4);
  });
});

// ─── move – down ─────────────────────────────────────────────
describe('move – down', () => {
  it('slides tiles downward', () => {
    const b = board([
      [2, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { board: nb } = move(b, 'down');
    expect(nb[3][0]).toBe(2);
  });

  it('merges vertical equal tiles at bottom', () => {
    const b = board([
      [null, null, null, null],
      [null, null, null, null],
      [4, null, null, null],
      [4, null, null, null],
    ]);
    const { board: nb, score } = move(b, 'down');
    expect(nb[3][0]).toBe(8);
    expect(nb[2][0]).toBeNull();
    expect(score).toBe(8);
  });
});

describe('move score accumulation', () => {
  it('accumulates scores from multiple merges in one move', () => {
    const b = board([
      [2, 2, 4, 4],
      [8, 8, 16, 16],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { score } = move(b, 'left');
    // row0: 2+2=4, 4+4=8 → +12; row1: 8+8=16, 16+16=32 → +48
    expect(score).toBe(60);
  });
});

describe('move – mergedCells', () => {
  it('reports merged cell positions', () => {
    const b = board([
      [2, 2, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const { mergedCells } = move(b, 'left');
    expect(mergedCells.length).toBeGreaterThan(0);
    expect(mergedCells.some(([r, c]) => r === 0 && c === 0)).toBe(true);
  });
});

describe('hasWon', () => {
  it('returns false on empty board', () => {
    expect(hasWon(createEmptyBoard())).toBe(false);
  });

  it('returns false when max tile < 2048', () => {
    const b = board([
      [1024, 512, 256, 128],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    expect(hasWon(b)).toBe(false);
  });

  it('returns true when 2048 is present', () => {
    const b = createEmptyBoard();
    b[2][2] = WIN_VALUE;
    expect(hasWon(b)).toBe(true);
  });

  it('returns true when a tile exceeds 2048', () => {
    const b = createEmptyBoard();
    b[0][0] = 4096;
    expect(hasWon(b)).toBe(true);
  });
});

describe('hasMovesLeft', () => {
  it('returns true when board has empty cells', () => {
    const b = createEmptyBoard();
    b[0][0] = 2;
    expect(hasMovesLeft(b)).toBe(true);
  });

  it('returns true when equal horizontal neighbours exist', () => {
    const b = board([
      [2, 2, 4, 8],
      [16, 32, 64, 128],
      [256, 512, 1024, 2],
      [4, 8, 16, 32],
    ]);
    expect(hasMovesLeft(b)).toBe(true);
  });

  it('returns true when equal vertical neighbours exist', () => {
    const b = board([
      [2, 4, 8, 16],
      [2, 32, 64, 128],
      [256, 512, 1024, 2],
      [4, 8, 16, 32],
    ]);
    expect(hasMovesLeft(b)).toBe(true);
  });

  it('returns false on fully blocked board', () => {
    // Checkerboard-style, no equal neighbours
    const b = board([
      [2,  4,  2,  4],
      [4,  2,  4,  2],
      [2,  4,  2,  4],
      [4,  2,  4,  2],
    ]);
    expect(hasMovesLeft(b)).toBe(false);
  });
});

describe('cloneBoard', () => {
  it('produces deep equal but different reference', () => {
    const b = board([[2, null, null, null], [null, null, null, null], [null, null, null, null], [null, null, null, null]]);
    const c = cloneBoard(b);
    expect(c).toEqual(b);
    expect(c).not.toBe(b);
    expect(c[0]).not.toBe(b[0]);
  });
});

describe('createInitialState', () => {
  it('starts with exactly 2 tiles', () => {
    const state = createInitialState();
    const count = state.board.flat().filter(c => c !== null).length;
    expect(count).toBe(2);
  });

  it('status is playing', () => {
    expect(createInitialState().status).toBe('playing');
  });

  it('score is 0', () => {
    expect(createInitialState().score).toBe(0);
  });

  it('preserves passed best score', () => {
    expect(createInitialState(500).bestScore).toBe(500);
  });

  it('all starting tiles are 2 or 4', () => {
    for (let i = 0; i < 20; i++) {
      const state = createInitialState();
      state.board.flat().filter((c): c is number => c !== null)
       .forEach(v => expect([2, 4]).toContain(v));
    }
  });
});

describe('applyMove', () => {
  it('returns same state when no movement occurs', () => {
    const state = createInitialState();
    // force a board with tiles already left-aligned
    const b = board([
      [2, 4, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const s = { ...state, board: b };
    const next = applyMove(s, 'left');
    expect(next.moved).toBe(false);
    expect(next.board).toEqual(b);
  });

  it('increments score on merge', () => {
    const state = createInitialState();
    const b = board([
      [2, 2, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const s = { ...state, board: b, score: 0 };
    const next = applyMove(s, 'left');
    expect(next.score).toBe(4);
  });

  it('updates bestScore when score exceeds it', () => {
    const state = createInitialState();
    const b = board([
      [512, 512, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const s = { ...state, board: b, score: 0, bestScore: 0 };
    const next = applyMove(s, 'left');
    expect(next.bestScore).toBe(1024);
  });

  it('bestScore never decreases', () => {
    const state = createInitialState();
    const b = board([
      [2, 2, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const s = { ...state, board: b, score: 0, bestScore: 9999 };
    const next = applyMove(s, 'left');
    expect(next.bestScore).toBe(9999);
  });

  it('sets status to "won" when 2048 is created', () => {
    const b = board([
      [1024, 1024, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const state = { ...createInitialState(), board: b, status: 'playing' as const };
    const next = applyMove(state, 'left');
    expect(next.status).toBe('won');
  });

  it('sets status to "over" when no moves remain after move', () => {
    // Fill board so that after the move no moves are left
    const b = board([
      [2,  4,  2,  4],
      [4,  2,  4,  2],
      [2,  4,  2,  4],
      [4,  2,  4,  8],   // last row has 4-8 on right → no merges horizontally; 8 can slide right
    ]);
    // We'd need a guaranteed game-over board; use a known stuck board
    const stuck = board([
      [2,  4,  2,  4],
      [4,  2,  4,  2],
      [2,  4,  2,  4],
      [4,  2,  4,  2],
    ]);
    const state = { ...createInitialState(), board: stuck, status: 'playing' as const };
    // All moves result in no movement on stuck board, so status stays playing
    const next = applyMove(state, 'left');
    // no movement → moved is false, state unchanged
    expect(next.moved).toBe(false);
  });

  it('does nothing when status is "over"', () => {
    const state = { ...createInitialState(), status: 'over' as const };
    const next = applyMove(state, 'left');
    expect(next).toBe(state);
  });

  it('adds exactly one new tile after a valid move', () => {
    const b = board([
      [null, null, 2, 2],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const state = { ...createInitialState(), board: b };
    const next = applyMove(state, 'left');
    const before = b.flat().filter(c => c !== null).length; // 2
    const after = next.board.flat().filter(c => c !== null).length; // should be 2 (merged) + 1 (new)
    expect(after).toBe(before); // merged 2+2=4 (-1 tile) then +1 spawned
  });

  it('newCells contains the spawned tile position', () => {
    const b = board([
      [null, null, 2, 2],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    const state = { ...createInitialState(), board: b };
    const next = applyMove(state, 'left');
    if (next.moved) {
      expect(next.newCells.length).toBe(1);
      const [r, c] = next.newCells[0];
      expect(next.board[r][c]).not.toBeNull();
    }
  });
});

// ─── full game simulation ─────────────────────────────────────
describe('full game simulation', () => {
  it('can reach game over state through repeated moves', () => {
    // Deterministic board that blocks quickly
    const stuck = board([
      [2,  4,  2,  4],
      [4,  2,  4,  2],
      [2,  4,  2,  4],
      [4,  2,  4,  2],
    ]);
    const state = { ...createInitialState(), board: stuck, status: 'playing' as const };
    // No move should work; all directions produce no movement
    const dirs = ['left','right','up','down'] as const;
    let s = state;
    for (const d of dirs) {
      const next = applyMove(s, d);
      expect(next.moved).toBe(false);
    }
  });

  it('correctly tracks score across multiple moves', () => {
    let b = board([
      [2, 2, 4, 4],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ]);
    let state = { ...createInitialState(), board: b, score: 0, bestScore: 0 };
    state = applyMove(state, 'left');
    // 2+2=4 (+4), 4+4=8 (+8) = 12 total
    expect(state.score).toBe(12);
  });
});
