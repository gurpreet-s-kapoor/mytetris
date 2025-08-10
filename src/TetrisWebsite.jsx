import React, { useState, useEffect, useRef } from "react";
import "./tetris.css";

/* Playable Tetris (plain CSS)
   - Keyboard controls: ← → move, ↓ soft drop, ↑ / X / Space rotate, Space also does rotate, P pause, Enter start
   - Shows next piece, score, level, lines
*/

const WIDTH = 10;
const HEIGHT = 20;
const LEVEL_SPEED = (level) => Math.max(1000 - (level - 1) * 75, 100);

const TETROMINOS = {
  I: { shape: [[1,1,1,1]], color: "cyan" },
  J: { shape: [[1,0,0],[1,1,1]], color: "blue" },
  L: { shape: [[0,0,1],[1,1,1]], color: "orange" },
  O: { shape: [[1,1],[1,1]], color: "yellow" },
  S: { shape: [[0,1,1],[1,1,0]], color: "green" },
  T: { shape: [[0,1,0],[1,1,1]], color: "purple" },
  Z: { shape: [[1,1,0],[0,1,1]], color: "red" },
};

const tetrominoKeys = Object.keys(TETROMINOS);

function rotate(matrix) {
  const N = matrix.length;
  const M = matrix[0].length;
  const res = Array.from({ length: M }, () => new Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < M; c++) {
      res[c][N - 1 - r] = matrix[r][c];
    }
  }
  return res;
}

function randomTetromino() {
  const key = tetrominoKeys[Math.floor(Math.random() * tetrominoKeys.length)];
  const { shape, color } = TETROMINOS[key];
  return { key, shape: shape.map(row => row.slice()), color };
}

function createEmptyGrid() {
  return Array.from({ length: HEIGHT }, () => Array.from({ length: WIDTH }, () => null));
}

function canPlace(grid, shape, x, y) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const gx = x + c;
        const gy = y + r;
        if (gx < 0 || gx >= WIDTH || gy >= HEIGHT) return false;
        if (gy >= 0 && grid[gy][gx]) return false;
      }
    }
  }
  return true;
}

function placePiece(grid, shape, x, y, color) {
  const newGrid = grid.map(row => row.slice());
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        const gx = x + c;
        const gy = y + r;
        if (gy >= 0 && gy < HEIGHT && gx >= 0 && gx < WIDTH) {
          newGrid[gy][gx] = color;
        }
      }
    }
  }
  return newGrid;
}

function clearLines(grid) {
  let lines = 0;
  const newGrid = grid.filter(row => {
    const full = row.every(cell => cell !== null);
    if (full) lines++;
    return !full;
  });
  while (newGrid.length < HEIGHT) newGrid.unshift(Array.from({ length: WIDTH }, () => null));
  return { grid: newGrid, linesCleared: lines };
}

export default function TetrisWebsite() {
  const [grid, setGrid] = useState(() => createEmptyGrid());
  const [current, setCurrent] = useState(() => {
    const p = randomTetromino();
    return { ...p, x: Math.floor((WIDTH - p.shape[0].length)/2), y: -1 };
  });
  const [nextPiece, setNextPiece] = useState(() => randomTetromino());
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lines, setLines] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const lastDropRef = useRef(Date.now());

  // keyboard
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Enter" && !isRunning) { startGame(); return; }
      if (e.key.toLowerCase() === "p") { setIsRunning(r => !r); return; }
      if (!isRunning || gameOver) return;
      if (e.key === "ArrowLeft") move(-1);
      else if (e.key === "ArrowRight") move(1);
      else if (e.key === "ArrowDown") softDrop();
      else if (e.key === "ArrowUp" || e.key.toLowerCase() === "x" || e.code === "Space") rotatePiece();
      else if (e.code === "Space") { /* handled above as rotate */ }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRunning, gameOver, current, grid]);

  // main tick
  useEffect(() => {
    let t;
    if (isRunning && !gameOver) {
      t = setInterval(() => {
        const now = Date.now();
        const speed = LEVEL_SPEED(level);
        if (now - lastDropRef.current >= speed) {
          lastDropRef.current = now;
          drop();
        }
      }, 50);
    }
    return () => clearInterval(t);
  }, [isRunning, gameOver, current, grid, level]);

  function startGame() {
    setGrid(createEmptyGrid());
    const p = randomTetromino();
    setCurrent({...p, x: Math.floor((WIDTH - p.shape[0].length)/2), y: -1});
    setNextPiece(randomTetromino());
    setScore(0); setLevel(1); setLines(0); setGameOver(false); setIsRunning(true);
    lastDropRef.current = Date.now();
  }

  function move(dir) {
    const nx = current.x + dir;
    if (canPlace(grid, current.shape, nx, current.y)) setCurrent(c => ({ ...c, x: nx }));
  }

  function softDrop() {
    if (canPlace(grid, current.shape, current.x, current.y + 1)) {
      setCurrent(c => ({ ...c, y: c.y + 1 }));
    } else {
      lockPiece();
    }
  }

  function drop() {
    if (canPlace(grid, current.shape, current.x, current.y + 1)) {
      setCurrent(c => ({ ...c, y: c.y + 1 }));
    } else {
      lockPiece();
    }
  }

  function rotatePiece() {
    const rotated = rotate(current.shape);
    if (canPlace(grid, rotated, current.x, current.y)) setCurrent(c => ({ ...c, shape: rotated }));
    else if (canPlace(grid, rotated, current.x - 1, current.y)) setCurrent(c => ({ ...c, x: c.x - 1, shape: rotated }));
    else if (canPlace(grid, rotated, current.x + 1, current.y)) setCurrent(c => ({ ...c, x: c.x + 1, shape: rotated }));
  }

  function lockPiece() {
    // if locking while above top -> game over
    if (current.y < 0 && !canPlace(grid, current.shape, current.x, current.y)) {
      setGameOver(true); setIsRunning(false); return;
    }
    const newGrid = placePiece(grid, current.shape, current.x, current.y, current.color);
    const { grid: cleared, linesCleared } = clearLines(newGrid);

    if (linesCleared > 0) {
      const pts = [0,40,100,300,1200];
      setScore(s => s + pts[linesCleared] * level);
      setLines(L => L + linesCleared);
      const newLevel = Math.floor((lines + linesCleared) / 10) + 1;
      setLevel(newLevel);
    }

    setGrid(cleared);

    const nxt = nextPiece;
    const startX = Math.floor((WIDTH - nxt.shape[0].length)/2);
    const startY = -1;
    if (!canPlace(cleared, nxt.shape, startX, startY)) {
      setGameOver(true); setIsRunning(false); return;
    }
    setCurrent({ ...nxt, x: startX, y: startY });
    setNextPiece(randomTetromino());
  }

  function hardDrop() {
    let y = current.y;
    while (canPlace(grid, current.shape, current.x, y + 1)) y++;
    setCurrent(c => ({ ...c, y }));
    lockPiece();
  }

  // viewGrid merges current falling piece with grid for rendering
  const viewGrid = (() => {
    const g = grid.map(r => r.slice());
    for (let r = 0; r < current.shape.length; r++) {
      for (let c = 0; c < current.shape[r].length; c++) {
        if (current.shape[r][c]) {
          const gx = current.x + c;
          const gy = current.y + r;
          if (gy >= 0 && gy < HEIGHT && gx >= 0 && gx < WIDTH) {
            g[gy][gx] = current.color + "_f"; // falling mark
          }
        }
      }
    }
    return g;
  })();

  return (
    <div className="page">
      <div className="inner">
        <div className="game-area">
          <div className="top-bar">
            <h1>Block Blast (Tetris)</h1>
            <div className="controls-inline">
              <button onClick={startGame} className="btn">Start</button>
              <button onClick={() => setIsRunning(r => !r)} className="btn">{isRunning ? "Pause" : "Resume"}</button>
              <button onClick={() => { setGrid(createEmptyGrid()); setGameOver(false); setIsRunning(false); }} className="btn">Reset</button>
            </div>
          </div>

          <div className="main-grid-and-sidebar">
            <div className="grid-panel">
              <div className="grid">
                {viewGrid.map((row, rIdx) =>
                  <div key={rIdx} className="row">
                    {row.map((cell, cIdx) => {
                      const key = `${rIdx}-${cIdx}`;
                      const className = cell ? `cell ${cell}` : "cell empty";
                      return <div key={key} className={className}></div>;
                    })}
                  </div>
                )}
              </div>
              <div className="hint">Tip: ← → move • ↓ soft drop • ↑ / X / Space rotate • P pause • Enter start</div>
            </div>

            <div className="sidebar">
              <div className="panel">
                <div className="panel-title">Next</div>
                <div className="next-preview">
                  {nextPiece.shape.map((row, r) => (
                    <div key={r} className="next-row">
                      {row.map((cell, c) => (
                        <div key={c} className={`next-cell ${cell ? nextPiece.color : "empty"}`}></div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel">
                <div className="panel-title">Score</div>
                <div className="panel-value">{score}</div>
              </div>

              <div className="panel">
                <div className="panel-title">Level</div>
                <div className="panel-value">{level}</div>
              </div>

              <div className="panel">
                <div className="panel-title">Lines</div>
                <div className="panel-value">{lines}</div>
              </div>

              {gameOver && (
                <div className="game-over">
                  <div className="go-text">Game Over</div>
                  <div className="go-sub">Press Start to try again</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
