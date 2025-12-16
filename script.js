// Конфигурация Telegram-бота
const TELEGRAM_CONFIG = {
    botToken: '', // Замените на токен вашего бота
    chatId: ''    // Замените на chat ID получателя
};

// Состояние игры
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X'; // X - игрок, O - компьютер
let gameActive = true;
let gameOver = false;

// Элементы DOM
const cells = document.querySelectorAll('.cell');
const statusElement = document.getElementById('status');
const promoModal = document.getElementById('promoModal');
const loseModal = document.getElementById('loseModal');
const promoCodeElement = document.getElementById('promoCode');

// Комбинации для победы
const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Горизонтальные
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Вертикальные
    [0, 4, 8], [2, 4, 6]              // Диагональные
];

// Инициализация игры
function initGame() {
    cells.forEach((cell, index) => {
        cell.addEventListener('click', () => handleCellClick(index));
        cell.classList.remove('x', 'o', 'disabled');
        cell.textContent = '';
    });
    resetGame();
}

// Обработка клика по ячейке
function handleCellClick(index) {
    if (board[index] !== '' || !gameActive || currentPlayer !== 'X') {
        return;
    }

    makeMove(index, 'X');
    
    if (checkWinner()) {
        return;
    }

    if (checkDraw()) {
        return;
    }

    // Ход компьютера
    setTimeout(() => {
        if (gameActive) {
            computerMove();
        }
    }, 500);
}

// Сделать ход
function makeMove(index, player) {
    board[index] = player;
    const cell = cells[index];
    cell.textContent = player === 'X' ? '❌' : '⭕';
    cell.classList.add(player === 'X' ? 'x' : 'o');
    cell.classList.add('disabled');
}

// Ход компьютера (AI)
function computerMove() {
    if (!gameActive) return;

    // 1. Проверяем, может ли компьютер выиграть
    let move = findWinningMove('O');
    if (move !== -1) {
        makeMove(move, 'O');
        checkWinner();
        return;
    }

    // 2. Блокируем выигрыш игрока
    move = findWinningMove('X');
    if (move !== -1) {
        makeMove(move, 'O');
        checkWinner();
        return;
    }

    // 3. Занимаем центр, если свободен
    if (board[4] === '') {
        makeMove(4, 'O');
        checkWinner();
        return;
    }

    // 4. Занимаем углы
    const corners = [0, 2, 6, 8];
    const availableCorners = corners.filter(i => board[i] === '');
    if (availableCorners.length > 0) {
        const randomCorner = availableCorners[Math.floor(Math.random() * availableCorners.length)];
        makeMove(randomCorner, 'O');
        checkWinner();
        return;
    }

    // 5. Случайный ход
    const availableMoves = board.map((cell, index) => cell === '' ? index : null).filter(val => val !== null);
    if (availableMoves.length > 0) {
        const randomMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        makeMove(randomMove, 'O');
        checkWinner();
    }
}

// Поиск выигрышного хода
function findWinningMove(player) {
    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        const values = [board[a], board[b], board[c]];
        const playerCount = values.filter(v => v === player).length;
        const emptyCount = values.filter(v => v === '').length;

        if (playerCount === 2 && emptyCount === 1) {
            return condition.find(index => board[index] === '');
        }
    }
    return -1;
}

// Проверка на победу
function checkWinner() {
    let roundWon = false;
    let winner = '';

    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        if (board[a] === '' || board[b] === '' || board[c] === '') {
            continue;
        }
        if (board[a] === board[b] && board[b] === board[c]) {
            roundWon = true;
            winner = board[a];
            break;
        }
    }

    if (roundWon) {
        gameActive = false;
        gameOver = true;
        
        if (winner === 'X') {
            // Игрок выиграл
            handlePlayerWin();
        } else {
            // Компьютер выиграл
            handlePlayerLose();
        }
        return true;
    }
    return false;
}

// Проверка на ничью
function checkDraw() {
    if (!board.includes('') && gameActive) {
        gameActive = false;
        gameOver = true;
        statusElement.textContent = 'Ничья!';
        setTimeout(() => {
            resetGame();
        }, 2000);
        return true;
    }
    return false;
}

// Обработка победы игрока
function handlePlayerWin() {
    statusElement.textContent = 'Вы выиграли! 🎉';
    
    // Генерация промокода
    const promoCode = generatePromoCode();
    promoCodeElement.textContent = promoCode;
    
    // Показ модального окна
    promoModal.classList.add('show');
    
    // Отправка сообщения в Telegram
    sendTelegramMessage(`Победа! Промокод выдан: ${promoCode}`);
}

// Обработка проигрыша игрока
function handlePlayerLose() {
    statusElement.textContent = 'Вы проиграли 😔';
    
    // Показ модального окна
    loseModal.classList.add('show');
    
    // Отправка сообщения в Telegram
    sendTelegramMessage('Проигрыш');
}

// Генерация 5-значного промокода
function generatePromoCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Исключаем похожие символы
    let code = '';
    for (let i = 0; i < 5; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Отправка сообщения в Telegram
async function sendTelegramMessage(message) {
    if (!TELEGRAM_CONFIG.botToken || !TELEGRAM_CONFIG.chatId) {
        console.warn('Telegram конфигурация не настроена. Сообщение не отправлено:', message);
        return;
    }

    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_CONFIG.botToken}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: TELEGRAM_CONFIG.chatId,
                text: message,
                parse_mode: 'HTML'
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        if (!data.ok) {
            throw new Error(`Telegram API error: ${data.description}`);
        }
    } catch (error) {
        console.error('Ошибка при отправке сообщения в Telegram:', error);
    }
}

// Сброс игры
function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    currentPlayer = 'X';
    gameActive = true;
    gameOver = false;
    statusElement.textContent = 'Ваш ход';
    
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('x', 'o', 'disabled');
    });
    
    promoModal.classList.remove('show');
    loseModal.classList.remove('show');
}

// Инициализация при загрузке страницы
initGame();

