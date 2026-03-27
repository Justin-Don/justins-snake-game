export const GRID_SIZE = 16;
export const INITIAL_DIRECTION = "right";
export const TICK_MS = 160;

const DIRECTION_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

const OPPOSITE_DIRECTIONS = {
  up: "down",
  down: "up",
  left: "right",
  right: "left"
};

export function createInitialSnake(size = GRID_SIZE) {
  const start = Math.floor(size / 2);
  return [
    { x: start, y: start },
    { x: start - 1, y: start },
    { x: start - 2, y: start }
  ];
}

export function createInitialState({ size = GRID_SIZE, rng = Math.random } = {}) {
  const snake = createInitialSnake(size);

  return {
    size,
    snake,
    direction: INITIAL_DIRECTION,
    pendingDirection: INITIAL_DIRECTION,
    food: getNextFoodPosition({ size, snake, rng }),
    score: 0,
    status: "ready"
  };
}

export function getNextFoodPosition({ size, snake, rng = Math.random }) {
  const occupied = new Set(snake.map(({ x, y }) => `${x},${y}`));
  const openCells = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) {
        openCells.push({ x, y });
      }
    }
  }

  if (openCells.length === 0) {
    return null;
  }

  const index = Math.min(openCells.length - 1, Math.floor(rng() * openCells.length));
  return openCells[index];
}

export function setDirection(state, nextDirection) {
  if (!(nextDirection in DIRECTION_VECTORS)) {
    return state;
  }

  if (OPPOSITE_DIRECTIONS[state.direction] === nextDirection) {
    return state;
  }

  return {
    ...state,
    pendingDirection: nextDirection
  };
}

export function startGame(state) {
  if (state.status === "game-over") {
    return state;
  }

  return {
    ...state,
    status: "running"
  };
}

export function togglePause(state) {
  if (state.status === "game-over" || state.status === "ready") {
    return state;
  }

  return {
    ...state,
    status: state.status === "paused" ? "running" : "paused"
  };
}

export function restartGame({ size = GRID_SIZE, rng = Math.random } = {}) {
  return createInitialState({ size, rng });
}

export function stepGame(state, { rng = Math.random } = {}) {
  if (state.status !== "running") {
    return state;
  }

  const direction = state.pendingDirection;
  const vector = DIRECTION_VECTORS[direction];
  const head = state.snake[0];
  const nextHead = { x: head.x + vector.x, y: head.y + vector.y };

  if (isOutsideBoard(nextHead, state.size)) {
    return {
      ...state,
      direction,
      status: "game-over"
    };
  }

  const willEat = positionsEqual(nextHead, state.food);
  const bodyToCheck = willEat ? state.snake : state.snake.slice(0, -1);

  if (bodyToCheck.some((segment) => positionsEqual(segment, nextHead))) {
    return {
      ...state,
      direction,
      status: "game-over"
    };
  }

  const nextSnake = [nextHead, ...state.snake];
  let nextFood = state.food;
  let nextScore = state.score;

  if (willEat) {
    nextScore += 1;
    nextFood = getNextFoodPosition({ size: state.size, snake: nextSnake, rng });
  } else {
    nextSnake.pop();
  }

  return {
    ...state,
    snake: nextSnake,
    direction,
    pendingDirection: direction,
    food: nextFood,
    score: nextScore,
    status: nextFood === null ? "game-over" : state.status
  };
}

export function getCellType(state, x, y) {
  const isFood = state.food && state.food.x === x && state.food.y === y;
  const snakeIndex = state.snake.findIndex((segment) => segment.x === x && segment.y === y);

  if (snakeIndex === 0) {
    return "head";
  }

  if (snakeIndex > 0) {
    return "snake";
  }

  if (isFood) {
    return "food";
  }

  return "empty";
}

function isOutsideBoard(position, size) {
  return position.x < 0 || position.x >= size || position.y < 0 || position.y >= size;
}

function positionsEqual(a, b) {
  return Boolean(a && b) && a.x === b.x && a.y === b.y;
}
