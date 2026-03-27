import {
  GRID_SIZE,
  TICK_MS,
  createInitialState,
  getCellType,
  restartGame,
  setDirection,
  startGame,
  stepGame,
  togglePause
} from "./game.js";

const board = document.querySelector("#board");
const snakeOverlay = document.querySelector("#snake-overlay");
const foodOverlay = document.querySelector("#food-overlay");
const scoreValue = document.querySelector("#score");
const statusValue = document.querySelector("#status");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const directionButtons = document.querySelectorAll("[data-direction]");

let state = createInitialState({ size: GRID_SIZE });
let timerId = null;

function render() {
  scoreValue.textContent = String(state.score);
  statusValue.textContent = formatStatus(state.status);

  board.replaceChildren();

  for (let y = 0; y < state.size; y += 1) {
    for (let x = 0; x < state.size; x += 1) {
      const cell = document.createElement("div");
      const type = getCellType(state, x, y);
      cell.className = `cell${type === "food" ? " cell-food-target" : ""}`;
      board.append(cell);
    }
  }
  renderSnakeOverlay();
  renderFoodOverlay();
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const directionMap = {
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down",
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right"
  };

  if (key in directionMap) {
    event.preventDefault();
    handleDirection(directionMap[key]);
    return;
  }

  if (key === " ") {
    event.preventDefault();
    toggleGamePause();
    return;
  }

  if (key === "enter") {
    event.preventDefault();
    restart();
  }
});

function renderSnakeOverlay() {
  const viewBoxSize = state.size * 100;
  snakeOverlay.setAttribute("viewBox", `0 0 ${viewBoxSize} ${viewBoxSize}`);

  if (state.snake.length === 0) {
    snakeOverlay.replaceChildren();
    return;
  }

  const points = state.snake.map((segment) => `${segment.x * 100 + 50},${segment.y * 100 + 50}`).join(" ");
  const head = state.snake[0];
  const neck = state.snake[1] || head;
  const tail = state.snake[state.snake.length - 1];
  const preTail = state.snake[state.snake.length - 2] || tail;

  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  defs.innerHTML = `
    <linearGradient id="snake-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#92e77b"></stop>
      <stop offset="50%" stop-color="#58ab55"></stop>
      <stop offset="100%" stop-color="#2f6f36"></stop>
    </linearGradient>
  `;

  const shadow = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  shadow.setAttribute("points", points);
  shadow.setAttribute("fill", "none");
  shadow.setAttribute("stroke", "rgba(34, 66, 29, 0.18)");
  shadow.setAttribute("stroke-width", "60");
  shadow.setAttribute("stroke-linecap", "round");
  shadow.setAttribute("stroke-linejoin", "round");
  shadow.setAttribute("transform", "translate(6 8)");

  const body = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  body.setAttribute("points", points);
  body.setAttribute("fill", "none");
  body.setAttribute("stroke", "url(#snake-gradient)");
  body.setAttribute("stroke-width", "54");
  body.setAttribute("stroke-opacity", "0.78");
  body.setAttribute("stroke-linecap", "round");
  body.setAttribute("stroke-linejoin", "round");

  const stripe = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  stripe.setAttribute("points", points);
  stripe.setAttribute("fill", "none");
  stripe.setAttribute("stroke", "rgba(235, 255, 214, 0.52)");
  stripe.setAttribute("stroke-width", "18");
  stripe.setAttribute("stroke-opacity", "0.5");
  stripe.setAttribute("stroke-linecap", "round");
  stripe.setAttribute("stroke-linejoin", "round");
  stripe.setAttribute("stroke-dasharray", "1 34");

  group.append(defs, shadow, body, stripe, createTailPolygon(tail, preTail), createHeadGroup(head, neck));
  snakeOverlay.replaceChildren(group);
}

function createHeadGroup(head, neck) {
  const angle = Math.atan2(head.y - neck.y, head.x - neck.x) * (180 / Math.PI);
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("transform", `translate(${head.x * 100 + 50} ${head.y * 100 + 50}) rotate(${angle})`);
  group.innerHTML = `
    <ellipse cx="0" cy="0" rx="38" ry="31" fill="#5ead55" stroke="#2f6f36" stroke-width="3"></ellipse>
    <ellipse cx="-10" cy="-9" rx="13" ry="11" fill="rgba(255,255,255,0.14)"></ellipse>
    <circle cx="12" cy="-9" r="6.5" fill="#fff"></circle>
    <circle cx="14" cy="-9" r="3" fill="#111"></circle>
    <circle cx="12" cy="9" r="6.5" fill="#fff"></circle>
    <circle cx="14" cy="9" r="3" fill="#111"></circle>
    <path d="M 33 0 C 46 -2, 56 -2, 70 0" stroke="#b54f6a" stroke-width="4.5" stroke-linecap="round" fill="none"></path>
    <path d="M 70 0 L 83 -7" stroke="#b54f6a" stroke-width="2.5" stroke-linecap="round"></path>
    <path d="M 70 0 L 83 7" stroke="#b54f6a" stroke-width="2.5" stroke-linecap="round"></path>
  `;
  return group;
}

function createTailPolygon(tail, preTail) {
  const dx = tail.x - preTail.x;
  const dy = tail.y - preTail.y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("transform", `translate(${tail.x * 100 + 50} ${tail.y * 100 + 50}) rotate(${angle})`);
  group.innerHTML = `
    <path d="M 10 0 C -2 -11, -18 -13, -38 0 C -18 13, -2 11, 10 0 Z" fill="rgba(55, 124, 61, 0.88)"></path>
    <path d="M -2 0 C -14 -5, -24 -5, -34 0 C -24 5, -14 5, -2 0 Z" fill="rgba(235, 255, 214, 0.24)"></path>
    <ellipse cx="-30" cy="0" rx="7" ry="4.5" fill="rgba(55, 124, 61, 0.78)"></ellipse>
  `;
  return group;
}

function renderFoodOverlay() {
  foodOverlay.replaceChildren();

  if (!state.food) {
    return;
  }

  const mouse = document.createElement("div");
  mouse.className = "mouse";
  mouse.style.gridColumnStart = String(state.food.x + 1);
  mouse.style.gridRowStart = String(state.food.y + 1);
  mouse.innerHTML = `
    <span class="mouse-ear mouse-ear-left"></span>
    <span class="mouse-ear mouse-ear-right"></span>
    <span class="mouse-eye"></span>
    <span class="mouse-nose"></span>
    <span class="mouse-whiskers"></span>
    <span class="mouse-tail"></span>
  `;
  foodOverlay.append(mouse);
}

function syncTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }

  if (state.status === "running") {
    timerId = window.setInterval(() => {
      state = stepGame(state);
      render();
      syncTimer();
    }, TICK_MS);
  }
}

function beginGame() {
  state = startGame(state);
  render();
  syncTimer();
}

function restart() {
  state = restartGame({ size: GRID_SIZE });
  render();
  syncTimer();
}

function handleDirection(nextDirection) {
  state = setDirection(state, nextDirection);

  if (state.status === "ready") {
    state = startGame(state);
  }

  render();
  syncTimer();
}

function toggleGamePause() {
  state = state.status === "ready" ? startGame(state) : togglePause(state);
  render();
  syncTimer();
}

function formatStatus(status) {
  if (status === "ready") {
    return "At Rest";
  }

  if (status === "running") {
    return "In Quest";
  }

  if (status === "paused") {
    return "Quest Held";
  }

  if (status === "game-over") {
    return "Fallen";
  }

  return status;
}

startButton.addEventListener("click", beginGame);
pauseButton.addEventListener("click", toggleGamePause);
restartButton.addEventListener("click", restart);

for (const button of directionButtons) {
  button.addEventListener("click", () => {
    handleDirection(button.dataset.direction);
  });
}

render();
