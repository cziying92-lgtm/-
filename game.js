const ELEMENTS = {
    0: "",
    1: "🔥",
    2: "💧",
    3: "🌱",
    4: "💨",
    5: "☀️",
    6: "🌙"
};

const LEVELS = [
    {
        id: 1,
        // 初始盤面
        grid: [
            [1, 0, 0, 0, 0, 6],
            [0, 2, 0, 0, 5, 0],
            [0, 0, 3, 4, 0, 0],
            [0, 0, 4, 3, 0, 0],
            [0, 5, 0, 0, 2, 0],
            [6, 0, 0, 0, 0, 1]
        ],
        // 經典 2x3 區域
        shapes: [
            [0, 0, 0, 1, 1, 1],
            [0, 0, 0, 1, 1, 1],
            [2, 2, 2, 3, 3, 3],
            [2, 2, 2, 3, 3, 3],
            [4, 4, 4, 5, 5, 5],
            [4, 4, 4, 5, 5, 5]
        ],
        resonance: [[1, 2, 4], [4, 3, 1]]
    },
    {
        id: 2,
        grid: [
            [0, 0, 2, 0, 0, 0],
            [0, 1, 0, 0, 4, 0],
            [0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0],
            [0, 5, 0, 0, 1, 0],
            [0, 0, 6, 0, 0, 0]
        ],
        // 3x2 直立區域
        shapes: [
            [0, 0, 1, 1, 2, 2],
            [0, 0, 1, 1, 2, 2],
            [0, 0, 1, 1, 2, 2],
            [3, 3, 4, 4, 5, 5],
            [3, 3, 4, 4, 5, 5],
            [3, 3, 4, 4, 5, 5]
        ],
        resonance: [[0, 1, 3], [5, 4, 2]]
    },
    {
        id: 3,
        grid: [
            [0, 0, 0, 0, 0, 0],
            [0, 3, 0, 0, 2, 0],
            [0, 0, 1, 5, 0, 0],
            [0, 0, 6, 4, 0, 0],
            [0, 4, 0, 0, 3, 0],
            [0, 0, 0, 0, 0, 0]
        ],
        // 垂直長條形區域 (6x1)
        shapes: [
            [0, 1, 2, 3, 4, 5],
            [0, 1, 2, 3, 4, 5],
            [0, 1, 2, 3, 4, 5],
            [0, 1, 2, 3, 4, 5],
            [0, 1, 2, 3, 4, 5],
            [0, 1, 2, 3, 4, 5]
        ],
        resonance: [[0, 0, 6], [5, 5, 1], [2, 0, 4], [3, 5, 2]]
    }
];

class ElementalSudoku {
    constructor() {
        this.board = [];
        this.solution = [];
        this.currentLevelIdx = 0;
        this.selectedCell = null;
        this.lives = 3;
        this.score = 0;
        this.hints = 3;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadLevel(0);
    }

    setupEventListeners() {
        document.querySelectorAll('.picker-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const value = parseInt(btn.dataset.value);
                this.makeMove(value);
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key >= '1' && e.key <= '6') {
                this.makeMove(parseInt(e.key));
            } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
                this.makeMove(0);
            }
        });
    }

    loadLevel(idx) {
        this.currentLevelIdx = idx;
        const levelData = LEVELS[idx];
        this.board = levelData.grid.map(row => [...row]);
        
        // 確保每一關都能算出解法
        this.solution = this.solveBoard(levelData.grid, levelData.shapes);
        
        this.lives = 3;
        this.hints = 3;
        this.selectedCell = null;
        this.updateStats();
        this.renderBoard();
        this.hideOverlay();
        document.getElementById('current-level').innerText = levelData.id;
        document.getElementById('message-area').innerText = `關卡 ${levelData.id} 開始！找出共鳴點獲取高分。`;
        document.getElementById('hint-btn').disabled = false;
    }

    solveBoard(grid, shapes) {
        const tempBoard = grid.map(row => [...row]);
        if (this.solveRecursive(tempBoard, shapes)) {
            return tempBoard;
        }
        console.error("Solver failed for level:", this.currentLevelIdx + 1);
        return grid.map(row => [...row]); // Fallback to current grid
    }

    solveRecursive(board, shapes) {
        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
                if (board[r][c] === 0) {
                    for (let val = 1; val <= 6; val++) {
                        if (this.isValidForSolver(board, r, c, val, shapes)) {
                            board[r][c] = val;
                            if (this.solveRecursive(board, shapes)) return true;
                            board[r][c] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    isValidForSolver(board, row, col, value, shapes) {
        const shapeId = shapes[row][col];
        for (let i = 0; i < 6; i++) {
            if (board[row][i] === value) return false;
            if (board[i][col] === value) return false;
        }
        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
                if (shapes[r][c] === shapeId && board[r][c] === value) return false;
            }
        }
        return true;
    }

    useHint() {
        if (this.hints <= 0) return;

        const emptyCells = [];
        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
                if (this.board[r][c] === 0) emptyCells.push({ r, c });
            }
        }

        if (emptyCells.length === 0) return;

        let target;
        // 如果有選中的格子且是空的，優先填入
        if (this.selectedCell && this.board[this.selectedCell.r][this.selectedCell.c] === 0) {
            target = this.selectedCell;
        } else {
            target = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        }

        const { r, c } = target;
        const correctValue = this.solution[r][c];
        
        if (correctValue === 0) {
            // 如果 solver 沒解出來，則找一個合法的暫時值
            for(let v=1; v<=6; v++) {
                if(this.isValidMove(r, c, v)) {
                    this.applyMove(r, c, v, true);
                    break;
                }
            }
        } else {
            this.hints--;
            this.selectCell(r, c);
            this.applyMove(r, c, correctValue, true);
            this.updateStats();
            this.showMessage("💡 提示：為你填入了一個正確元素！", "success");
        }

        if (this.hints <= 0) {
            document.getElementById('hint-btn').disabled = true;
        }
    }

    makeMove(value) {
        if (!this.selectedCell) return;
        const { r, c } = this.selectedCell;
        this.applyMove(r, c, value);
    }

    applyMove(r, c, value, isHint = false) {
        if (value === 0) {
            this.board[r][c] = 0;
            this.updateCellUI(r, c, 0);
            return;
        }

        if (isHint || this.isValidMove(r, c, value)) {
            const isFirstTime = this.board[r][c] === 0;
            this.board[r][c] = value;
            this.updateCellUI(r, c, value);

            const levelData = LEVELS[this.currentLevelIdx];
            const resonance = levelData.resonance.find(res => res[0] === r && res[1] === c);
            if (resonance && resonance[2] === value && isFirstTime) {
                this.score += 50;
                this.showMessage("✨ 產生共鳴！獲得額外 50 分！", "success");
            } else if (isFirstTime) {
                this.score += 10;
            }

            this.updateStats();
            this.checkWin();
        } else {
            this.triggerError(r, c);
            this.lives--;
            this.updateStats();
            this.showMessage("⚠️ 元素衝突！失去一個生命值。", "error");

            if (this.lives <= 0) {
                this.showOverlay("遊戲結束", "你耗盡了所有生命值。再試一次吧！");
            }
        }
    }

    isValidMove(row, col, value) {
        const levelData = LEVELS[this.currentLevelIdx];
        const shapeId = levelData.shapes[row][col];

        for (let i = 0; i < 6; i++) {
            if (i !== col && this.board[row][i] === value) return false;
            if (i !== row && this.board[i][col] === value) return false;
        }

        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
                if ((r !== row || c !== col) &&
                    levelData.shapes[r][c] === shapeId &&
                    this.board[r][c] === value) {
                    return false;
                }
            }
        }
        return true;
    }

    renderBoard() {
        const boardEl = document.getElementById('game-board');
        boardEl.innerHTML = '';
        const levelData = LEVELS[this.currentLevelIdx];

        for (let r = 0; r < 6; r++) {
            for (let c = 0; c < 6; c++) {
                const cellEl = document.createElement('div');
                cellEl.classList.add('cell');
                cellEl.dataset.row = r;
                cellEl.dataset.col = c;

                if (levelData.grid[r][c] !== 0) {
                    cellEl.innerText = ELEMENTS[levelData.grid[r][c]];
                    cellEl.classList.add('fixed');
                } else {
                    cellEl.innerText = ELEMENTS[this.board[r][c]];
                    cellEl.addEventListener('click', () => this.selectCell(r, c));
                }

                const isResonance = levelData.resonance.some(res => res[0] === r && res[1] === c);
                if (isResonance) cellEl.classList.add('resonance');

                this.addJigsawBorders(cellEl, r, c, levelData.shapes);
                boardEl.appendChild(cellEl);
            }
        }
    }

    addJigsawBorders(el, r, c, shapes) {
        const currentShape = shapes[r][c];
        if (r === 0 || shapes[r-1][c] !== currentShape) el.classList.add('border-top');
        if (c === 5 || shapes[r][c+1] !== currentShape) el.classList.add('border-right');
        if (r === 5 || shapes[r+1][c] !== currentShape) el.classList.add('border-bottom');
        if (c === 0 || shapes[r][c-1] !== currentShape) el.classList.add('border-left');
    }

    selectCell(r, c) {
        if (LEVELS[this.currentLevelIdx].grid[r][c] !== 0) return;
        document.querySelectorAll('.cell').forEach(el => el.classList.remove('selected'));
        const cellEl = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        if (cellEl) cellEl.classList.add('selected');
        this.selectedCell = { r, c };
    }

    updateCellUI(r, c, value) {
        const cellEl = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        if (cellEl) {
            cellEl.innerText = ELEMENTS[value];
            cellEl.classList.remove('error');
        }
    }

    triggerError(r, c) {
        const cellEl = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        if (cellEl) {
            cellEl.classList.add('error');
            setTimeout(() => cellEl.classList.remove('error'), 500);
        }
    }

    updateStats() {
        document.getElementById('score').innerText = this.score;
        document.getElementById('lives').innerText = "❤️".repeat(this.lives);
        document.getElementById('hints-count').innerText = this.hints;
    }

    showMessage(msg, type) {
        const area = document.getElementById('message-area');
        area.innerText = msg;
        area.style.color = type === 'error' ? 'var(--error-color)' : 'var(--success-color)';
        setTimeout(() => {
            area.style.color = '#94a3b8';
            if (area.innerText === msg) area.innerText = "繼續努力！";
        }, 2000);
    }

    checkWin() {
        const isComplete = this.board.every(row => row.every(cell => cell !== 0));
        if (isComplete) {
            const nextLevel = this.currentLevelIdx + 1;
            if (nextLevel < LEVELS.length) {
                this.showOverlay("恭喜過關！", `你完成了關卡 ${LEVELS[this.currentLevelIdx].id}！總積分：${this.score}`);
                const btn = document.getElementById('restart-btn');
                btn.innerText = "下一關";
                btn.onclick = () => this.loadLevel(nextLevel);
            } else {
                this.showOverlay("最終勝利！", `你完成了所有關卡！大師級積分：${this.score}`);
                document.getElementById('restart-btn').innerText = "重新開始遊戲";
                document.getElementById('restart-btn').onclick = () => {
                    this.score = 0;
                    this.loadLevel(0);
                };
            }
        }
    }

    showOverlay(title, msg) {
        document.getElementById('overlay-title').innerText = title;
        document.getElementById('overlay-message').innerText = msg;
        document.getElementById('overlay').classList.remove('hidden');
    }

    hideOverlay() {
        document.getElementById('overlay').classList.add('hidden');
    }

    restart() {
        this.loadLevel(this.currentLevelIdx);
    }
}

const game = new ElementalSudoku();
