(() => {
  const WINNING_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  const HUMAN = 'X';
  const AI = '0';

  const state = {
    board: Array(9).fill(null),
    currentPlayer: HUMAN,
    mode: 'pvp', // 'pvp' | 'ai'
    difficulty: 'hard', // 'easy' | 'medium' | 'hard'
    gameOver: false,
    aiThinking: false,
    scores: {
      X: 0,
      '0': 0,
      draw: 0,
    },
  };

  const boardEl = document.getElementById('board');
  const cells = Array.from(document.querySelectorAll('.cell'));
  const statusEl = document.getElementById('status');
  const scoreXEl = document.getElementById('score-x');
  const scoreOEl = document.getElementById('score-o');
  const scoreDrawEl = document.getElementById('score-draw');
  const labelOEl = document.getElementById('label-o');
  const difficultyWrap = document.getElementById('difficulty-wrap');
  const difficultySelect = document.getElementById('difficulty');
  const modeButtons = Array.from(document.querySelectorAll('.btn-toggle'));
  const restartBtn = document.getElementById('btn-restart');
  const resetScoreBtn = document.getElementById('btn-reset-score');

  let aiTimeoutId = null;

  function checkWinner(board) {
    for (const line of WINNING_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return null;
  }

  function isDraw(board) {
    return board.every((cell) => cell !== null);
  }

  function getAvailableMoves(board) {
    const moves = [];
    for (let i = 0; i < board.length; i += 1) {
      if (board[i] === null) {
        moves.push(i);
      }
    }
    return moves;
  }

  function minimax(board, depth, isMaximizing) {
    const result = checkWinner(board);
    if (result) {
      return result.winner === AI ? 10 - depth : depth - 10;
    }
    if (isDraw(board)) {
      return 0;
    }

    const available = getAvailableMoves(board);
    if (isMaximizing) {
      let bestScore = -Infinity;
      for (const idx of available) {
        board[idx] = AI;
        const score = minimax(board, depth + 1, false);
        board[idx] = null;
        if (score > bestScore) {
          bestScore = score;
        }
      }
      return bestScore;
    }

    let bestScore = Infinity;
    for (const idx of available) {
      board[idx] = HUMAN;
      const score = minimax(board, depth + 1, true);
      board[idx] = null;
      if (score < bestScore) {
        bestScore = score;
      }
    }
    return bestScore;
  }

  function pickBestMove(board) {
    const available = getAvailableMoves(board);
    // Use center immediately on empty board to avoid unnecessary full-tree search.
    if (available.length === 9) {
      return 4;
    }

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const idx of available) {
      board[idx] = AI;
      const score = minimax(board, 0, false);
      board[idx] = null;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [idx];
      } else if (score === bestScore) {
        bestMoves.push(idx);
      }
    }

    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function pickAiMove() {
    const available = getAvailableMoves(state.board);
    if (available.length === 0) {
      return null;
    }

    if (state.difficulty === 'easy') {
      return available[Math.floor(Math.random() * available.length)];
    }

    if (state.difficulty === 'medium' && Math.random() < 0.45) {
      return available[Math.floor(Math.random() * available.length)];
    }

    return pickBestMove([...state.board]);
  }

  function renderStatus(textHtml) {
    statusEl.innerHTML = textHtml;
  }

  function updateTurnStatus() {
    const markClass = state.currentPlayer === HUMAN ? 'mark-x' : 'mark-o';
    if (state.mode === 'ai' && state.currentPlayer === AI) {
      renderStatus(`Calculatorul (<span class="${markClass}">${AI}</span>) gândește...`);
      return;
    }
    renderStatus(`Rândul lui <span class="${markClass}">${state.currentPlayer}</span>`);
  }

  function updateScoreboard() {
    scoreXEl.textContent = String(state.scores.X);
    scoreOEl.textContent = String(state.scores['0']);
    scoreDrawEl.textContent = String(state.scores.draw);
  }

  function renderBoard(winningLine = []) {
    const winOrder = new Map(winningLine.map((cellIdx, order) => [cellIdx, order]));
    boardEl.classList.toggle('has-winner', winningLine.length > 0);

    cells.forEach((cell, idx) => {
      const value = state.board[idx];
      cell.textContent = value ?? '';
      cell.classList.remove('x', 'o', 'win');

      if (value === HUMAN) {
        cell.classList.add('x');
      } else if (value === AI) {
        cell.classList.add('o');
      }

      const order = winOrder.get(idx);
      if (order !== undefined) {
        cell.classList.add('win');
        cell.style.setProperty('--win-delay', `${order * 90}ms`);
      } else {
        cell.style.removeProperty('--win-delay');
      }

      const cellLabel = value ? `Celula ${idx + 1}, ${value}` : `Celula ${idx + 1}, goală`;
      cell.setAttribute('aria-label', cellLabel);
      cell.disabled = state.gameOver || state.aiThinking || value !== null;
    });
  }

  function handleMove(index) {
    if (state.gameOver || state.board[index] !== null) {
      return;
    }

    state.board[index] = state.currentPlayer;
    const winResult = checkWinner(state.board);

    if (winResult) {
      state.gameOver = true;
      state.scores[winResult.winner] += 1;
      updateScoreboard();
      renderBoard(winResult.line);

      if (state.mode === 'ai' && winResult.winner === AI) {
        renderStatus('<span class="mark-win">Calculatorul (0) a câștigat!</span>');
      } else {
        const markClass = winResult.winner === HUMAN ? 'mark-x' : 'mark-o';
        renderStatus(`<span class="mark-win">Jucătorul <span class="${markClass}">${winResult.winner}</span> a câștigat!</span>`);
      }
      return;
    }

    if (isDraw(state.board)) {
      state.gameOver = true;
      state.scores.draw += 1;
      updateScoreboard();
      renderBoard();
      renderStatus('Egalitate!');
      return;
    }

    state.currentPlayer = state.currentPlayer === HUMAN ? AI : HUMAN;
    updateTurnStatus();
    renderBoard();

    if (state.mode === 'ai' && state.currentPlayer === AI) {
      scheduleAiMove();
    }
  }

  function scheduleAiMove() {
    state.aiThinking = true;
    renderBoard();
    aiTimeoutId = window.setTimeout(() => {
      state.aiThinking = false;
      aiTimeoutId = null;
      const move = pickAiMove();
      if (move !== null) {
        handleMove(move);
      }
    }, 280);
  }

  function startNewRound() {
    if (aiTimeoutId !== null) {
      window.clearTimeout(aiTimeoutId);
      aiTimeoutId = null;
    }
    state.board = Array(9).fill(null);
    state.currentPlayer = HUMAN;
    state.gameOver = false;
    state.aiThinking = false;
    updateTurnStatus();
    renderBoard();
  }

  function resetScores() {
    state.scores = { X: 0, '0': 0, draw: 0 };
    updateScoreboard();
    startNewRound();
  }

  function setMode(mode) {
    if (state.mode === mode) {
      return;
    }
    state.mode = mode;
    modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    difficultyWrap.classList.toggle('hidden', mode !== 'ai');
    labelOEl.textContent = mode === 'ai' ? 'Calculator 0' : 'Jucător 0';
    resetScores();
  }

  cells.forEach((cell) => {
    cell.addEventListener('click', () => {
      if (state.aiThinking) {
        return;
      }
      const index = Number(cell.dataset.index);
      handleMove(index);
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
    });
  });

  difficultySelect.addEventListener('change', (event) => {
    state.difficulty = event.target.value;
    startNewRound();
  });

  restartBtn.addEventListener('click', startNewRound);
  resetScoreBtn.addEventListener('click', resetScores);

  updateScoreboard();
  updateTurnStatus();
  renderBoard();
})();
