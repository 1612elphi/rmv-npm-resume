import blessed from 'blessed';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load word pools from JSON file
function loadWordPools() {
  const wordsPath = join(__dirname, '../data/words.json');
  return JSON.parse(readFileSync(wordsPath, 'utf8'));
}

const WORD_POOLS = loadWordPools();

function getWordPool(level) {
  if (level <= 2) return [...WORD_POOLS.easy, ...WORD_POOLS.themed];
  if (level <= 5) return [...WORD_POOLS.medium, ...WORD_POOLS.themed];
  return [...WORD_POOLS.hard, ...WORD_POOLS.medium, ...WORD_POOLS.themed];
}

export function createGamePage(parent, state, switchToPage) {
  // Game state
  const gameState = {
    isPlaying: true,
    isPaused: false,
    isGameOver: false,
    score: 0,
    lives: 3,
    level: 1,
    tickInterval: 300,
    spawnRate: 2000,
    activeWords: [],
    currentInput: '',
    showLevelUp: false,
    isFrozen: false,
    isSlowdown: false,
    effectMessage: ''
  };

  let gameLoopInterval;
  let spawnInterval;
  let pauseBox = null;
  let screen = null;

  // Main page container
  const page = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  });

  // Header box
  const headerBox = blessed.box({
    top: 0,
    left: 0,
    width: '100%',
    height: 3,
    border: { type: 'line' },
    style: {
      border: { fg: 'yellow' }
    },
    tags: true
  });

  // Game area (where words fall)
  const gameArea = blessed.box({
    top: 3,
    left: 0,
    width: '100%',
    height: '100%-8',
    tags: true
  });

  // Input box
  const inputBox = blessed.box({
    bottom: 2,
    left: 0,
    width: '100%',
    height: 3,
    border: { type: 'line' },
    style: {
      border: { fg: 'yellow' },
    },
    tags: true
  });

  // Help/status bar
  const helpBox = blessed.box({
    bottom: 0,
    left: 0,
    width: '100%',
    height: 2,
    content: ' {yellow-fg}type words to destroy them{/yellow-fg} • {gray-fg}esc to pause{/gray-fg} • {gray-fg}q to quit{/gray-fg}',
    tags: true,
    style: {
      fg: 'white'
    }
  });

  // Game over overlay (initially hidden)
  const gameOverBox = blessed.box({
    top: 'center',
    left: 'center',
    width: 50,
    height: 10,
    border: { type: 'double' },
    style: {
      border: { fg: 'red' },
    },
    tags: true,
    hidden: true
  });

  // Append all widgets
  page.append(headerBox);
  page.append(gameArea);
  page.append(inputBox);
  page.append(helpBox);
  page.append(gameOverBox);

  // Helper Functions

  function updateHeader() {
    const hearts = '<3 '.repeat(gameState.lives);
    const emptyHearts = 'XX '.repeat(Math.max(0, 3 - gameState.lives));

    const levelUpText = gameState.showLevelUp ? `{yellow-fg}{bold}    LEVEL UP!{/bold}{/yellow-fg}` : '';
    const effectText = gameState.effectMessage ? `{cyan-fg}    ${gameState.effectMessage}{/cyan-fg}` : '';

    headerBox.setContent(
      ` {yellow-fg}{bold}typequest{/bold}{/yellow-fg}` +
      `    {red-fg}${hearts}{/red-fg}{gray-fg}${emptyHearts}{/gray-fg}` +
      `    {yellow-fg}score: ${gameState.score.toString().padStart(4, '0')}{/yellow-fg}` +
      `    {white-fg}lv: ${gameState.level}{/white-fg}` +
      levelUpText +
      effectText
    );
  }

  function updateInputDisplay() {
    inputBox.setContent(` {green-fg}>{/green-fg} {white-fg}${gameState.currentInput}{/white-fg}_`);
    if (screen) screen.render();
  }

  function renderWord(word) {
    const matched = word.text.substring(0, word.matched);
    const remaining = word.text.substring(word.matched);

    // Special words show in their designated color
    if (word.special) {
      return `{${word.color}-fg}{bold}${matched}${remaining}{/bold}{/${word.color}-fg}`;
    }

    // Normal words: yellow matched, white remaining
    return `{yellow-fg}{bold}${matched}{/bold}{/yellow-fg}{white-fg}${remaining}{/white-fg}`;
  }

  function renderGame() {
    // Clear all children from game area (prevent memory leaks)
    const children = [...gameArea.children];
    children.forEach(child => child.detach());

    // Create new blessed.text widget for each active word
    gameState.activeWords.forEach(word => {
      const wordWidget = blessed.text({
        top: word.y,
        left: word.x,
        content: renderWord(word),
        tags: true
      });
      gameArea.append(wordWidget);
    });

    // Update header and input
    updateHeader();
    updateInputDisplay();

    // Render screen
    if (screen) screen.render();
  }

  function spawnWord() {
    // Limit max concurrent words
    if (gameState.activeWords.length >= 8) return;

    // 15% chance to spawn a special word
    const isSpecial = Math.random() < 0.15;
    let wordText, wordColor, wordEffect, wordData;

    if (isSpecial && WORD_POOLS.special) {
      // Pick a random special word
      const specialWords = WORD_POOLS.special;
      wordData = specialWords[Math.floor(Math.random() * specialWords.length)];
      wordText = wordData.word;
      wordColor = wordData.color;
      wordEffect = wordData.effect;
    } else {
      // Normal word
      const wordPool = getWordPool(gameState.level);
      wordText = wordPool[Math.floor(Math.random() * wordPool.length)];
    }

    // Calculate safe spawn area
    const maxX = Math.max(5, gameArea.width - wordText.length - 2);
    const randomX = Math.floor(Math.random() * maxX) + 1;

    // Check if spawn position is clear (avoid overlap)
    const isClear = !gameState.activeWords.some(existingWord =>
      existingWord.y < 3 &&
      Math.abs(existingWord.x - randomX) < wordText.length + 2
    );

    if (!isClear) return; // Skip this spawn

    const newWord = {
      text: wordText,
      x: randomX,
      y: 1,
      matched: 0,
      id: Date.now() + Math.random(),
      special: isSpecial,
      color: wordColor,
      effect: wordEffect
    };

    gameState.activeWords.push(newWord);
  }

  function moveWords() {
    // Don't move words if frozen
    if (gameState.isFrozen) return;

    gameState.activeWords.forEach(word => {
      word.y += 1;
    });
  }

  function checkCollisions() {
    const bottomY = gameArea.height - 2;
    const collided = gameState.activeWords.filter(word => word.y >= bottomY);

    collided.forEach(word => {
      gameState.lives -= 1;

      if (gameState.lives <= 0) {
        gameOver();
      }
    });

    // Remove collided words
    gameState.activeWords = gameState.activeWords.filter(word => word.y < bottomY);
  }

  function checkWordMatch() {
    const input = gameState.currentInput;

    // Sort words by Y position (prioritize closest to bottom)
    const sortedWords = [...gameState.activeWords].sort((a, b) => b.y - a.y);

    for (let word of sortedWords) {
      if (word.text.startsWith(input)) {
        word.matched = input.length;

        // Complete match - destroy word
        if (input === word.text) {
          destroyWord(word);
          return;
        }
        break; // Only match one word at a time
      }
    }

    // Reset highlights if no match
    gameState.activeWords.forEach(w => w.matched = 0);
  }

  function checkSecretCode() {
    const input = gameState.currentInput;

    // Check if input matches any secret code
    if (WORD_POOLS.secrets) {
      for (let secret of WORD_POOLS.secrets) {
        if (input === secret.code) {
          // Trigger secret effect
          gameState.effectMessage = secret.message;

          // Apply effect if any
          if (secret.effect === 'clear') {
            gameState.activeWords = [];
          }

          // Clear input
          gameState.currentInput = '';

          // Clear message after 3 seconds
          setTimeout(() => {
            gameState.effectMessage = '';
            if (screen) screen.render();
          }, 3000);

          return true;
        }
      }
    }
    return false;
  }

  function destroyWord(word) {
    // Remove from active words
    gameState.activeWords = gameState.activeWords.filter(w => w.id !== word.id);

    // Update score
    gameState.score += word.text.length * 10;
    gameState.currentInput = '';

    // Apply special effect if special word
    if (word.special) {
      applySpecialEffect(word.effect);
    }

    // Show destroy effect
    playDestroyEffect(word);

    // Check difficulty
    updateDifficulty();
  }

  function applySpecialEffect(effect) {
    switch (effect) {
      case 'slowdown':
        // Slow down game for 5 seconds
        gameState.isSlowdown = true;
        gameState.effectMessage = 'SLOWMO';
        const originalTick = gameState.tickInterval;
        gameState.tickInterval = gameState.tickInterval * 2; // Double interval = half speed

        clearInterval(gameLoopInterval);
        startGameLoop();

        setTimeout(() => {
          gameState.isSlowdown = false;
          gameState.effectMessage = '';
          gameState.tickInterval = originalTick;
          clearInterval(gameLoopInterval);
          startGameLoop();
        }, 5000);
        break;

      case 'life':
        // Add one life (max 5)
        if (gameState.lives < 5) {
          gameState.lives += 1;
          gameState.effectMessage = '+1 LIFE';
          setTimeout(() => { gameState.effectMessage = ''; }, 2000);
        }
        break;

      case 'points':
        // Bonus 100 points
        gameState.score += 100;
        gameState.effectMessage = '+100 BONUS';
        setTimeout(() => { gameState.effectMessage = ''; }, 2000);
        break;

      case 'clear':
        // Clear all words on screen
        gameState.activeWords = [];
        gameState.effectMessage = 'CLEARED!';
        setTimeout(() => { gameState.effectMessage = ''; }, 2000);
        break;

      case 'freeze':
        // Freeze words for 3 seconds
        gameState.isFrozen = true;
        gameState.effectMessage = 'FROZEN';
        setTimeout(() => {
          gameState.isFrozen = false;
          gameState.effectMessage = '';
        }, 3000);
        break;
    }
  }

  function playDestroyEffect(word) {
    // Create temporary explosion text
    const explosion = blessed.text({
      top: word.y,
      left: word.x,
      content: '{yellow-fg}***{/yellow-fg}',
      tags: true
    });
    gameArea.append(explosion);

    // Remove after 200ms
    setTimeout(() => {
      explosion.detach();
      if (screen) screen.render();
    }, 200);
  }

  function updateDifficulty() {
    const newLevel = Math.floor(gameState.score / 100) + 1;

    if (newLevel > gameState.level) {
      gameState.level = newLevel;

      // Speed up (reduce intervals)
      gameState.tickInterval = Math.max(100, 300 - (newLevel * 20));
      gameState.spawnRate = Math.max(800, 2000 - (newLevel * 150));

      // Restart intervals with new timing
      clearInterval(gameLoopInterval);
      clearInterval(spawnInterval);
      startGameLoop();

      // Show level up notification
      showLevelUp();
    }
  }

  function showLevelUp() {
    gameState.showLevelUp = true;

    setTimeout(() => {
      gameState.showLevelUp = false;
      if (screen) screen.render();
    }, 2000);
  }

  function gameOver() {
    gameState.isPlaying = false;
    gameState.isGameOver = true;

    clearInterval(gameLoopInterval);
    clearInterval(spawnInterval);

    // Show game over screen
    gameOverBox.setContent(
      `\n  {red-fg}{bold}GAME OVER{/bold}{/red-fg}\n\n` +
      `  Final Score: {yellow-fg}${gameState.score}{/yellow-fg}\n` +
      `  Level Reached: {yellow-fg}${gameState.level}{/yellow-fg}\n\n` +
      `  {gray-fg}Press ENTER to play again{/gray-fg}\n` +
      `  {gray-fg}Press Q to exit{/gray-fg}`
    );
    gameOverBox.show();

    if (screen) screen.render();
  }

  function restartGame() {
    // Reset game state
    gameState.isPlaying = true;
    gameState.isPaused = false;
    gameState.isGameOver = false;
    gameState.score = 0;
    gameState.lives = 3;
    gameState.level = 1;
    gameState.activeWords = [];
    gameState.currentInput = '';
    gameState.tickInterval = 300;
    gameState.spawnRate = 2000;
    gameState.showLevelUp = false;
    gameState.isFrozen = false;
    gameState.isSlowdown = false;
    gameState.effectMessage = '';

    // Hide game over box
    gameOverBox.hide();

    // Start game
    startGameLoop();
    renderGame();
  }

  function togglePause() {
    if (gameState.isGameOver) return;

    gameState.isPaused = !gameState.isPaused;

    if (gameState.isPaused) {
      pauseBox = blessed.box({
        top: 'center',
        left: 'center',
        width: 28,
        height: 5,
        border: { type: 'line' },
        style: { border: { fg: 'yellow' } },
        content: '{yellow-fg}{bold}  PAUSED{/bold}{/yellow-fg}\n  ESC to resume\n  Q to quit',
        tags: true
      });
      page.append(pauseBox);
    } else {
      if (pauseBox) {
        pauseBox.detach();
        pauseBox = null;
      }
    }

    if (screen) screen.render();
  }

  function endGame() {
    clearInterval(gameLoopInterval);
    clearInterval(spawnInterval);
    gameState.isPlaying = false;
  }

  function startGameLoop() {
    // Main game loop - move words
    gameLoopInterval = setInterval(() => {
      if (!gameState.isPlaying || gameState.isPaused) return;

      moveWords();
      checkCollisions();
      renderGame();
    }, gameState.tickInterval);

    // Spawn new words
    spawnInterval = setInterval(() => {
      if (!gameState.isPlaying || gameState.isPaused) return;
      spawnWord();
    }, gameState.spawnRate);
  }

  // Event Handlers

  // Character input
  page.on('keypress', (ch, key) => {
    // Handle Q key specially - quit when paused/game over, otherwise type it
    if (key.name === 'q') {
      if (gameState.isPaused || gameState.isGameOver) {
        endGame();
        switchToPage('contact');
        return;
      }
      // Otherwise fall through to add 'q' to input
    }

    if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) return;

    if (key.name === 'backspace') {
      gameState.currentInput = gameState.currentInput.slice(0, -1);
      checkWordMatch();
      updateInputDisplay();
      return;
    }

    if (key.name === 'space') {
      gameState.currentInput += ' ';
      checkWordMatch();
      updateInputDisplay();
      return;
    }

    // Regular character input (a-z and numbers for secret codes)
    if (ch && ch.length === 1 && /[a-z0-9]/i.test(ch)) {
      gameState.currentInput += ch.toLowerCase();

      // Check for secret codes first
      if (!checkSecretCode()) {
        // If no secret triggered, check word match
        checkWordMatch();
      }

      updateInputDisplay();
    }
  });

  // Special keys
  page.key(['escape'], () => {
    if (!gameState.isGameOver) {
      // Toggle pause
      togglePause();
    } else {
      // If game over, exit
      endGame();
      switchToPage('contact');
    }
  });

  page.key(['enter'], () => {
    if (gameState.isGameOver) {
      restartGame();
    }
  });

  // Focus page for input
  page.focus();

  // Store screen reference when attached
  page.on('attach', () => {
    screen = page.screen;
  });

  // Cleanup on destroy
  page.on('destroy', () => {
    endGame();
  });

  // Start game
  startGameLoop();
  renderGame();

  return page;
}
