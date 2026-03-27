import assert from "node:assert/strict";

import {
  createInitialState,
  getNextFoodPosition,
  setDirection,
  startGame,
  stepGame
} from "../src/game.js";

const tests = [
  {
    name: "stepGame moves the snake in the active direction",
    run() {
      const readyState = createInitialState({ size: 8, rng: () => 0 });
      const runningState = startGame(readyState);
      const nextState = stepGame(runningState, { rng: () => 0 });

      assert.deepEqual(nextState.snake[0], { x: 5, y: 4 });
      assert.equal(nextState.score, 0);
      assert.equal(nextState.status, "running");
    }
  },
  {
    name: "setDirection ignores direct reversals",
    run() {
      const state = createInitialState({ size: 8, rng: () => 0 });
      const nextState = setDirection(state, "left");

      assert.equal(nextState.pendingDirection, "right");
    }
  },
  {
    name: "stepGame grows the snake and increments score after eating food",
    run() {
      const baseState = startGame(createInitialState({ size: 8, rng: () => 0 }));
      const state = {
        ...baseState,
        food: { x: 5, y: 4 }
      };
      const nextState = stepGame(state, { rng: () => 0 });

      assert.equal(nextState.score, 1);
      assert.equal(nextState.snake.length, state.snake.length + 1);
      assert.notDeepEqual(nextState.food, state.food);
    }
  },
  {
    name: "stepGame ends the game when the snake hits a wall",
    run() {
      const state = {
        ...startGame(createInitialState({ size: 4, rng: () => 0 })),
        snake: [
          { x: 3, y: 1 },
          { x: 2, y: 1 },
          { x: 1, y: 1 }
        ],
        direction: "right",
        pendingDirection: "right"
      };
      const nextState = stepGame(state, { rng: () => 0 });

      assert.equal(nextState.status, "game-over");
    }
  },
  {
    name: "stepGame ends the game when the snake collides with itself",
    run() {
      const state = {
        ...startGame(createInitialState({ size: 6, rng: () => 0 })),
        snake: [
          { x: 2, y: 2 },
          { x: 2, y: 3 },
          { x: 1, y: 3 },
          { x: 1, y: 2 },
          { x: 1, y: 1 },
          { x: 2, y: 1 }
        ],
        direction: "up",
        pendingDirection: "left",
        food: { x: 5, y: 5 }
      };
      const nextState = stepGame(state, { rng: () => 0 });

      assert.equal(nextState.status, "game-over");
    }
  },
  {
    name: "getNextFoodPosition only returns open cells",
    run() {
      const snake = [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 }
      ];
      const food = getNextFoodPosition({ size: 2, snake, rng: () => 0 });

      assert.deepEqual(food, { x: 1, y: 1 });
    }
  }
];

let failures = 0;

for (const test of tests) {
  try {
    test.run();
    console.log(`PASS ${test.name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${test.name}`);
    console.error(error);
  }
}

if (failures > 0) {
  process.exitCode = 1;
  console.error(`\n${failures} test(s) failed.`);
} else {
  console.log(`\nAll ${tests.length} tests passed.`);
}
