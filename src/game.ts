export type Cell = number | null;
export type Board = Cell[][];
export type Direction = 'up' | 'down' | 'left' | 'right';

export interface GameState {
  board: Board;
  score: number;
  bestScore: number;
  status: 'idle' | 'playing' | 'won' | 'over';
  moved: boolean;
  mergedCells: [number, number][];
  newCells: [number, number][];
}

export const GRID_SIZE = 4;
export const WIN_VALUE = 2048;

export function createEmptyBoard(): Board {
  return Array.from({ length: GRID_SIZE }, () =>
   Array.from({ length: GRID_SIZE }, () => null)
  );
}

export function getEmptyCells(board: Board): [number, number][] {
  const empty: [number, number][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] === null) empty.push([r, c]);
    }
  }
  return empty;
}

export function addRandomTile(
 board: Board,
 rng: () => number = Math.random
): { board: Board; position: [number, number] | null } {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return { board, position: null };

  const idx = Math.floor(rng() * empty.length);
  const [r, c] = empty[idx];
  const value = rng() < 0.9 ? 2 : 4;

  const newBoard = board.map(row => [...row]);
  newBoard[r][c] = value;
  return { board: newBoard, position: [r, c] };
}

function slideRow(row: Cell[]): { row: Cell[]; score: number; merged: number[] } {
  // Compact non-null values to the left
  const vals = row.filter((v): v is number => v !== null);
  const result: Cell[] = Array(GRID_SIZE).fill(null);
  const merged: number[] = [];
  let score = 0;
  let pos = 0;

  for (let i = 0; i < vals.length; i++) {
    if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
      const mergedVal = vals[i] * 2;
      result[pos] = mergedVal;
      merged.push(pos);
      score += mergedVal;
      i++; // skip next
    } else {
      result[pos] = vals[i];
    }
    pos++;
  }

  return { row: result, score, merged };
}

function rotateBoard90CW(board: Board): Board {
  const n = GRID_SIZE;
  return Array.from({ length: n }, (_, r) =>
   Array.from({ length: n }, (_, c) => board[n - 1 - c][r])
  );
}

function rotateBoardTimes(board: Board, times: number): Board {
  let b = board;
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) b = rotateBoard90CW(b);
  return b;
}

export function move(
 board: Board,
 direction: Direction
): { board: Board; score: number; moved: boolean; mergedCells: [number, number][] } {
  // Rotate so we always slide "left"
  const rotations: Record<Direction, number> = {
    left: 0,
    down: 1,
    right: 2,
    up: 3,
  };

  const rot = rotations[direction];
  let working = rotateBoardTimes(board, rot);

  let totalScore = 0;
  let moved = false;
  const mergedPositions: [number, number][] = [];

  const newWorking: Board = working.map((row, r) => {
    const { row: newRow, score, merged } = slideRow(row);
    totalScore += score;
    if (JSON.stringify(row) !== JSON.stringify(newRow)) moved = true;
    for (const col of merged) mergedPositions.push([r, col]);
    return newRow;
  });

  // Rotate back
  const finalBoard = rotateBoardTimes(newWorking, (4 - rot) % 4);

  // Transform merged positions back
  const finalMerged: [number, number][] = mergedPositions.map(([r, c]) => {
    // Rotate [r,c] back by same inverse
    let pos: [number, number] = [r, c];
    const invRot = (4 - rot) % 4;
    for (let i = 0; i < invRot; i++) {
      const [pr, pc] = pos;
      pos = [pc, GRID_SIZE - 1 - pr];
    }
    return pos;
  });

  return { board: finalBoard, score: totalScore, moved, mergedCells: finalMerged };
}

export function hasWon(board: Board): boolean {
  return board.some(row => row.some(cell => cell !== null && cell >= WIN_VALUE));
}

export function hasMovesLeft(board: Board): boolean {
  if (getEmptyCells(board).length > 0) return true;
  // Check horizontal merges
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE - 1; c++) {
      if (board[r][c] === board[r][c + 1]) return true;
    }
  }
  // Check vertical merges
  for (let r = 0; r < GRID_SIZE - 1; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

export function cloneBoard(board: Board): Board {
  return board.map(row => [...row]);
}

export function createInitialState(bestScore = 0): GameState {
  let board = createEmptyBoard();
  let pos1: [number, number] | null;
  let pos2: [number, number] | null;

  const r1 = addRandomTile(board);
  board = r1.board;
  pos1 = r1.position;

  const r2 = addRandomTile(board);
  board = r2.board;
  pos2 = r2.position;

  return {
    board,
    score: 0,
    bestScore,
    status: 'playing',
    moved: false,
    mergedCells: [],
    newCells: [pos1, pos2].filter((p): p is [number, number] => p !== null),
  };
}

export function applyMove(state: GameState, direction: Direction): GameState {
  if (state.status === 'over') return state;

  const { board, score, moved, mergedCells } = move(state.board, direction);

  if (!moved) return { ...state, moved: false, mergedCells: [], newCells: [] };

  const { board: newBoard, position } = addRandomTile(board);

  const newScore = state.score + score;
  const newBest = Math.max(state.bestScore, newScore);

  const won = hasWon(newBoard);
  const over = !hasMovesLeft(newBoard);

  return {
    board: newBoard,
    score: newScore,
    bestScore: newBest,
    status: won && state.status !== 'won' ? 'won' : over ? 'over' : 'playing',
    moved: true,
    mergedCells,
    newCells: position ? [position] : [],
  };
}
