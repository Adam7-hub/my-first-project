const CHOICE_ICONS = {
  rock: "🪨",
  paper: "📄",
  scissors: "✂️",
};

const BEATS = {
  rock: "scissors",
  paper: "rock",
  scissors: "paper",
};

const ROUND_TIME = 5;

const state = {
  mode: null,
  timer: ROUND_TIME,
  timerId: null,
  roundOver: false,
  friendTurn: 1,
  selectionLocked: false,
  selections: {
    left: null,
    right: null,
  },
  scores: {
    left: 0,
    right: 0,
  },
};

const welcomeScreen = document.getElementById("welcome-screen");
const gameScreen = document.getElementById("game-screen");
const timerEl = document.getElementById("timer");
const modeTitleEl = document.getElementById("mode-title");
const statusTextEl = document.getElementById("status-text");
const promptTitleEl = document.getElementById("prompt-title");

const leftTitleEl = document.getElementById("left-title");
const rightTitleEl = document.getElementById("right-title");
const leftHandEl = document.getElementById("left-hand");
const rightHandEl = document.getElementById("right-hand");
const leftChoiceLabelEl = document.getElementById("left-choice-label");
const rightChoiceLabelEl = document.getElementById("right-choice-label");
const leftLabelEl = document.getElementById("left-label");
const rightLabelEl = document.getElementById("right-label");
const leftScoreEl = document.getElementById("left-score");
const rightScoreEl = document.getElementById("right-score");

const modeButtons = document.querySelectorAll("[data-mode]");
const choiceButtons = document.querySelectorAll(".choice-btn");
const nextRoundBtn = document.getElementById("next-round");
const restartBtn = document.getElementById("restart-game");
const backHomeBtn = document.getElementById("back-home");

modeButtons.forEach((button) => {
  button.addEventListener("click", () => startMode(button.dataset.mode));
});

choiceButtons.forEach((button) => {
  button.addEventListener("click", () => handleChoice(button.dataset.choice));
});

nextRoundBtn.addEventListener("click", setupRound);
restartBtn.addEventListener("click", () => {
  state.scores.left = 0;
  state.scores.right = 0;
  setupRound();
});

backHomeBtn.addEventListener("click", () => {
  clearTimer();
  gameScreen.classList.replace("visible", "hidden");
  welcomeScreen.classList.replace("hidden", "visible");
});

function startMode(mode) {
  state.mode = mode;
  state.scores.left = 0;
  state.scores.right = 0;

  leftTitleEl.textContent = mode === "friend" ? "Player 1" : "Player";
  rightTitleEl.textContent = mode === "friend" ? "Player 2" : "Computer";
  leftLabelEl.textContent = mode === "friend" ? "Player 1" : "Player";
  rightLabelEl.textContent = mode === "friend" ? "Player 2" : "Computer";
  modeTitleEl.textContent =
    mode === "friend" ? "Mode: Play with Friend" : "Mode: Play with Computer";

  welcomeScreen.classList.replace("visible", "hidden");
  gameScreen.classList.replace("hidden", "visible");

  setupRound();
}

function setupRound() {
  clearTimer();
  state.timer = ROUND_TIME;
  state.roundOver = false;
  state.friendTurn = 1;
  state.selectionLocked = false;
  state.selections.left = null;
  state.selections.right = null;

  timerEl.textContent = String(state.timer);
  leftHandEl.textContent = "❔";
  rightHandEl.textContent = "❔";
  leftChoiceLabelEl.textContent = "Waiting...";
  rightChoiceLabelEl.textContent = "Waiting...";

  [leftHandEl, rightHandEl].forEach((el) => {
    el.classList.remove("win", "lose", "draw");
  });

  if (state.mode === "friend") {
    promptTitleEl.textContent = "Player 1: Choose your move";
    statusTextEl.textContent = "Pass device to Player 1 and choose within 5 seconds.";
  } else {
    promptTitleEl.textContent = "Choose your move";
    statusTextEl.textContent = "You have 5 seconds to make your choice.";
  }

  nextRoundBtn.disabled = true;
  setChoiceButtonsDisabled(false);
  updateScoreboard();

  state.timerId = setInterval(tick, 1000);
}

function tick() {
  state.timer -= 1;
  timerEl.textContent = String(Math.max(state.timer, 0));

  if (state.timer <= 0) {
    resolveTimeout();
  }
}

function resolveTimeout() {
  if (state.roundOver) {
    return;
  }

  if (state.mode === "friend") {
    if (!state.selections.left && !state.selections.right) {
      endRound("timeout-both");
      return;
    }

    if (!state.selections.left) {
      endRound("timeout-left");
      return;
    }

    if (!state.selections.right) {
      endRound("timeout-right");
      return;
    }
  } else {
    if (!state.selections.left) {
      endRound("timeout-left");
      return;
    }
  }
}

function handleChoice(choice) {
  if (state.roundOver || state.selectionLocked) {
    return;
  }

  if (state.mode === "friend") {
    if (state.friendTurn === 1) {
      state.selections.left = choice;
      leftChoiceLabelEl.textContent = "Locked in";
      statusTextEl.textContent = "Player 1 has selected. Pass to Player 2.";
      promptTitleEl.textContent = "Player 2: Choose your move";
      state.friendTurn = 2;
      return;
    }

    if (state.friendTurn === 2) {
      state.selections.right = choice;
      rightChoiceLabelEl.textContent = "Locked in";
      endRound("normal");
    }
  } else {
    state.selections.left = choice;
    state.selections.right = randomChoice();
    endRound("normal");
  }
}

function endRound(reason) {
  clearTimer();
  state.roundOver = true;
  state.selectionLocked = true;
  setChoiceButtonsDisabled(true);

  const left = state.selections.left;
  const right = state.selections.right;

  if (left) {
    leftHandEl.textContent = CHOICE_ICONS[left];
    leftChoiceLabelEl.textContent = capitalize(left);
  }

  if (right) {
    rightHandEl.textContent = CHOICE_ICONS[right];
    rightChoiceLabelEl.textContent = capitalize(right);
  }

  let outcome;
  if (reason === "timeout-left") {
    outcome = { winner: "right", text: timeoutMessage("left") };
  } else if (reason === "timeout-right") {
    outcome = { winner: "left", text: timeoutMessage("right") };
  } else if (reason === "timeout-both") {
    outcome = { winner: null, text: "No one selected in time. Round is void." };
  } else {
    outcome = getWinner(left, right);
  }

  applyOutcome(outcome.winner);
  statusTextEl.textContent = outcome.text;

  if (outcome.winner === "left") {
    state.scores.left += 1;
  } else if (outcome.winner === "right") {
    state.scores.right += 1;
  }

  updateScoreboard();
  nextRoundBtn.disabled = false;
}

function applyOutcome(winner) {
  [leftHandEl, rightHandEl].forEach((el) => {
    el.classList.remove("win", "lose", "draw");
  });

  if (!winner) {
    if (state.selections.left) {
      leftHandEl.classList.add("draw");
    }
    if (state.selections.right) {
      rightHandEl.classList.add("draw");
    }
    return;
  }

  if (winner === "left") {
    leftHandEl.classList.add("win");
    if (state.selections.right) {
      rightHandEl.classList.add("lose");
    }
  } else {
    rightHandEl.classList.add("win");
    if (state.selections.left) {
      leftHandEl.classList.add("lose");
    }
  }
}

function getWinner(left, right) {
  if (!left || !right) {
    return { winner: null, text: "Round ended with missing selections." };
  }

  if (left === right) {
    return { winner: null, text: `Draw! Both chose ${capitalize(left)}.` };
  }

  if (BEATS[left] === right) {
    const winText = state.mode === "friend" ? "Player 1 wins this round!" : "You win this round!";
    return { winner: "left", text: `${winText} ${capitalize(left)} beats ${capitalize(right)}.` };
  }

  const loseText = state.mode === "friend" ? "Player 2 wins this round!" : "Computer wins this round!";
  return { winner: "right", text: `${loseText} ${capitalize(right)} beats ${capitalize(left)}.` };
}

function timeoutMessage(sideTimedOut) {
  if (state.mode === "friend") {
    if (sideTimedOut === "left") {
      return "Player 1 ran out of time. Player 2 wins by timeout.";
    }
    return "Player 2 ran out of time. Player 1 wins by timeout.";
  }

  return "You ran out of time. Computer wins by timeout.";
}

function randomChoice() {
  const options = Object.keys(CHOICE_ICONS);
  return options[Math.floor(Math.random() * options.length)];
}

function setChoiceButtonsDisabled(disabled) {
  choiceButtons.forEach((btn) => {
    btn.disabled = disabled;
  });
}

function updateScoreboard() {
  leftScoreEl.textContent = String(state.scores.left);
  rightScoreEl.textContent = String(state.scores.right);
}

function clearTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
