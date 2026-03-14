// ================================
// Network+ Practice Engine (CLEAN)
// Part A: Core + MCQ + PBQ Core
// ================================

console.clear();
console.log("Clean Unified Engine Loaded");

// -------------------------------
// App State
// -------------------------------
let AppState = {
  questions: [],
  currentIndex: 0,
  score: 0,
  mode: null,
  type: "mcq" // mcq | pbq
};

// -------------------------------
// PBQ State
// -------------------------------
let PBQState = {
  draggedItem: null,
  placements: {},
  graded: false
};

// -------------------------------
// DOM References
// -------------------------------
const titleEl = document.getElementById("question-title");
const scenarioEl = document.getElementById("scenario");
const formEl = document.getElementById("question-form");
const resultsEl = document.getElementById("results");
const modeSelect = document.getElementById("mode-select");
const submitBtn = document.getElementById("submit-btn");

// -------------------------------
// Event Listeners
// -------------------------------
modeSelect.addEventListener("change", async function () {
  const value = this.value;
  if (!value) return;

  if (value === "FULL_EXAM") {
    await startFullExam();
    return;
  }

  await loadQuestionSet(value);
});

submitBtn.addEventListener("click", function () {
  handleSubmit();
});

// -------------------------------
// Load JSON
// -------------------------------
async function loadQuestionSet(path) {
  try {
    clearUI();
    const response = await fetch(path);
    const data = await response.json();

    if (data.type === "pbq") {
      AppState.questions = [data];
      AppState.currentIndex = 0;
      AppState.score = 0;
      AppState.mode = path;
      AppState.type = "pbq";

      resetPBQState();
      renderQuestion();
      return;
    }

    if (!data.questions || !Array.isArray(data.questions)) {
      throw new Error("Invalid MCQ JSON format");
    }

    AppState.questions = data.questions;
    AppState.currentIndex = 0;
    AppState.score = 0;
    AppState.mode = path;
    AppState.type = "mcq";

    renderQuestion();
  } catch (err) {
    console.error("Failed to load JSON:", err);
    renderError("Failed to load questions.");
  }
}

// -------------------------------
// Full Exam Mode (MCQs only)
// -------------------------------
async function startFullExam() {
  const files = [
    "mcqs/networking-concepts.json",
    "mcqs/infrastructure.json",
    "mcqs/network-operations.json",
    "mcqs/network-security.json",
    "mcqs/troubleshooting.json"
  ];

  let combined = [];

  try {
    for (let file of files) {
      const res = await fetch(file);
      const data = await res.json();
      if (data.questions && Array.isArray(data.questions)) {
        combined.push(...data.questions);
      }
    }

    shuffleArray(combined);

    AppState.questions = combined;
    AppState.currentIndex = 0;
    AppState.score = 0;
    AppState.mode = "FULL_EXAM";
    AppState.type = "mcq";

    renderQuestion();
  } catch (err) {
    console.error("Full exam failed:", err);
    renderError("Failed to load full exam.");
  }
}

// -------------------------------
// Render Router
// -------------------------------
function renderQuestion() {
  clearUI();

  const q = AppState.questions[AppState.currentIndex];
  if (!q) {
    renderResults();
    return;
  }

  titleEl.textContent = `Question ${AppState.currentIndex + 1}`;

  if (AppState.type === "pbq") {
    renderPBQ(q);
  } else {
    scenarioEl.textContent = q.question;
    renderMCQ(q);
  }
}

// ================================
// MCQ Engine
// ================================
function renderMCQ(q) {
  formEl.innerHTML = "";

  q.choices.forEach((choice, index) => {
    const label = document.createElement("label");
    const input = document.createElement("input");

    input.type = "radio";
    input.name = "choice";
    input.value = index;

    label.appendChild(input);
    label.appendChild(document.createTextNode(" " + choice));

    formEl.appendChild(label);
    formEl.appendChild(document.createElement("br"));
  });
}

// -------------------------------
// Submit Router
// -------------------------------
function handleSubmit() {
  if (AppState.type === "pbq") {
    handlePBQSubmit();
    return;
  }

  const selected = document.querySelector('input[name="choice"]:checked');
  if (!selected) {
    alert("Select an answer.");
    return;
  }

  const answer = parseInt(selected.value);
  const correct = AppState.questions[AppState.currentIndex].correct;

  if (answer === correct) {
    AppState.score++;
  }

  AppState.currentIndex++;
  renderQuestion();
}

// ================================
// PBQ Core Router
// ================================
function renderPBQ(q) {
  if (q.pbqType === "subnetting") {
    renderSubnettingPBQ(q);
  } else if (q.pbqType === "vlan") {
    renderVLANPBQ(q);
  } else if (q.pbqType === "routing") {
    renderRoutingPBQ(q);
  } else if (q.pbqType === "troubleshooting") {
    renderTroubleshootingPBQ(q);
  } else {
    formEl.innerHTML = "<p>PBQ type not supported.</p>";
  }
}

// -------------------------------
// PBQ Submit Router
// -------------------------------
function handlePBQSubmit() {
  const q = AppState.questions[0];
  if (!q) return;

  if (q.pbqType === "subnetting") {
    gradeSubnettingPBQ();
  } else if (q.pbqType === "vlan") {
    gradeVLANPBQ();
  } else if (q.pbqType === "routing") {
    gradeRoutingPBQ();
  } else if (q.pbqType === "troubleshooting") {
    gradeTroubleshootingPBQ();
  }
}

// ================================
// Drag & Drop Core
// ================================
function createDraggableItem(text, id) {
  const item = document.createElement("div");
  item.className = "pbq-item";
  item.textContent = text;
  item.draggable = true;
  item.dataset.id = id;

  item.addEventListener("dragstart", handleDragStart);
  item.addEventListener("dragend", handleDragEnd);

  return item;
}

function createDropZone(label, id) {
  const zone = document.createElement("div");
  zone.className = "pbq-zone";
  zone.dataset.id = id;

  const title = document.createElement("strong");
  title.textContent = label;
  zone.appendChild(title);

  zone.addEventListener("dragover", handleDragOver);
  zone.addEventListener("dragleave", handleDragLeave);
  zone.addEventListener("drop", handleDrop);

  return zone;
}

function handleDragStart() {
  PBQState.draggedItem = this;
  this.classList.add("dragging");
}

function handleDragEnd() {
  this.classList.remove("dragging");
  PBQState.draggedItem = null;
}

function handleDragOver(e) {
  e.preventDefault();
  this.classList.add("hovered");
}

function handleDragLeave() {
  this.classList.remove("hovered");
}

function handleDrop(e) {
  e.preventDefault();
  this.classList.remove("hovered");

  if (!PBQState.draggedItem) return;

  const zoneId = this.dataset.id;
  const itemId = PBQState.draggedItem.dataset.id;

  if (this.querySelector(".pbq-item")) return;

  this.appendChild(PBQState.draggedItem);
  PBQState.placements[zoneId] = itemId;
}

// ================================
// Utilities
// ================================
function resetPBQState() {
  PBQState = {
    draggedItem: null,
    placements: {},
    graded: false
  };
}

function lockPBQ() {
  PBQState.graded = true;
  document.querySelectorAll(".pbq-zone").forEach(zone => {
    zone.style.pointerEvents = "none";
  });
}

function retryPBQ() {
  resetPBQState();
  renderQuestion();
}

function clearUI() {
  titleEl.textContent = "";
  scenarioEl.textContent = "";
  formEl.innerHTML = "";
  resultsEl.innerHTML = "";
}

function renderResults() {
  clearUI();
  titleEl.textContent = "Session Complete";
  resultsEl.innerHTML = `
    <p>Score: ${AppState.score} / ${AppState.questions.length}</p>
    <button onclick="resetApp()">Return to Menu</button>
  `;
}

function renderError(msg) {
  clearUI();
  titleEl.textContent = "Error";
  scenarioEl.textContent = msg;
}

function resetApp() {
  AppState = {
    questions: [],
    currentIndex: 0,
    score: 0,
    mode: null,
    type: "mcq"
  };

  resetPBQState();
  clearUI();
  modeSelect.value = "";
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
// ================================
// PBQ Renderers + Graders
// ================================

// -------------------------------
// Subnetting PBQ
// -------------------------------
function renderSubnettingPBQ(pbq) {
  clearUI();
  resetPBQState();

  titleEl.textContent = pbq.title || "Subnetting PBQ";
  scenarioEl.textContent = pbq.prompt;

  const container = document.createElement("div");
  const itemBank = document.createElement("div");

  pbq.items.forEach(item => {
    itemBank.appendChild(createDraggableItem(item.label, item.id));
  });

  container.appendChild(itemBank);

  const zonesContainer = document.createElement("div");
  pbq.zones.forEach(zone => {
    zonesContainer.appendChild(createDropZone(zone.label, zone.id));
  });

  container.appendChild(zonesContainer);
  formEl.appendChild(container);
}

function gradeSubnettingPBQ() {
  if (PBQState.graded) return;

  const pbq = AppState.questions[0];
  const answers = pbq.answers;

  let correctCount = 0;
  const total = Object.keys(answers).length;

  document.querySelectorAll(".pbq-zone").forEach(zone => {
    const id = zone.dataset.id;
    const placed = PBQState.placements[id];
    const correct = answers[id];

    if (!placed) return;

    if (placed === correct) {
      zone.style.borderColor = "lime";
      correctCount++;
    } else {
      zone.style.borderColor = "red";
    }
  });

  showPBQScore("Subnetting", correctCount, total);
}

// -------------------------------
// VLAN PBQ
// -------------------------------
function renderVLANPBQ(pbq) {
  clearUI();
  resetPBQState();

  titleEl.textContent = pbq.title || "VLAN PBQ";
  scenarioEl.textContent = pbq.prompt;

  const container = document.createElement("div");

  const bank = document.createElement("div");
  pbq.vlans.forEach(vlan => {
    bank.appendChild(createDraggableItem(`VLAN ${vlan.id}`, `vlan-${vlan.id}`));
  });

  container.appendChild(bank);

  const switchesContainer = document.createElement("div");

  pbq.switches.forEach(sw => {
    const swDiv = document.createElement("div");
    swDiv.innerHTML = `<h4>${sw.name}</h4>`;

    sw.ports.forEach(port => {
      const zone = createDropZone(port.label, `${sw.id}-${port.id}`);
      zone.classList.add("port-zone");
      swDiv.appendChild(zone);
    });

    switchesContainer.appendChild(swDiv);
  });

  container.appendChild(switchesContainer);
  formEl.appendChild(container);
}

function gradeVLANPBQ() {
  if (PBQState.graded) return;

  const pbq = AppState.questions[0];
  const answers = pbq.answers;

  let correctCount = 0;
  const total = Object.keys(answers).length;

  document.querySelectorAll(".port-zone").forEach(zone => {
    const id = zone.dataset.id;
    const placed = PBQState.placements[id];
    const valid = answers[id];

    if (!placed) return;

    if (valid.includes(placed)) {
      zone.style.borderColor = "lime";
      correctCount++;
    } else {
      zone.style.borderColor = "red";
    }
  });

  showPBQScore("VLAN", correctCount, total);
}

// -------------------------------
// Routing PBQ
// -------------------------------
function renderRoutingPBQ(pbq) {
  clearUI();
  resetPBQState();

  titleEl.textContent = pbq.title || "Routing PBQ";
  scenarioEl.textContent = pbq.prompt;

  const container = document.createElement("div");

  const bank = document.createElement("div");
  pbq.routes.forEach(route => {
    bank.appendChild(createDraggableItem(route.label, route.id));
  });

  container.appendChild(bank);

  const routersContainer = document.createElement("div");

  pbq.routers.forEach(router => {
    const rDiv = document.createElement("div");
    rDiv.innerHTML = `<h4>${router.name}</h4>`;

    router.interfaces.forEach(intf => {
      const zone = createDropZone(intf.label, `${router.id}-${intf.id}`);
      zone.classList.add("interface-zone");
      rDiv.appendChild(zone);
    });

    routersContainer.appendChild(rDiv);
  });

  container.appendChild(routersContainer);
  formEl.appendChild(container);
}

function gradeRoutingPBQ() {
  if (PBQState.graded) return;

  const pbq = AppState.questions[0];
  const answers = pbq.answers;

  let correctCount = 0;
  const total = Object.keys(answers).length;

  document.querySelectorAll(".interface-zone").forEach(zone => {
    const id = zone.dataset.id;
    const placed = PBQState.placements[id];
    const correct = answers[id];

    if (!placed) return;

    if (placed === correct) {
      zone.style.borderColor = "lime";
      correctCount++;
    } else {
      zone.style.borderColor = "red";
    }
  });

  showPBQScore("Routing", correctCount, total);
}

// -------------------------------
// Troubleshooting PBQ (Multi-Answer)
// -------------------------------
function renderTroubleshootingPBQ(pbq) {
  clearUI();
  resetPBQState();

  titleEl.textContent = pbq.title || "Troubleshooting PBQ";
  scenarioEl.textContent = pbq.prompt;

  const container = document.createElement("div");

  const bank = document.createElement("div");
  pbq.issues.forEach(issue => {
    bank.appendChild(createDraggableItem(issue.label, issue.id));
  });

  container.appendChild(bank);

  const zonesContainer = document.createElement("div");
  pbq.zones.forEach(zone => {
    const z = createDropZone(zone.label, zone.id);
    z.classList.add("trouble-zone");
    zonesContainer.appendChild(z);
  });

  container.appendChild(zonesContainer);
  formEl.appendChild(container);
}

function gradeTroubleshootingPBQ() {
  if (PBQState.graded) return;

  const pbq = AppState.questions[0];
  const answers = pbq.answers;

  let correctCount = 0;
  const total = Object.keys(answers).length;

  document.querySelectorAll(".trouble-zone").forEach(zone => {
    const id = zone.dataset.id;
    const placed = PBQState.placements[id];
    const valid = answers[id];

    if (!placed) return;

    if (Array.isArray(valid)) {
      if (valid.includes(placed)) {
        zone.style.borderColor = "lime";
        correctCount++;
      } else {
        zone.style.borderColor = "red";
      }
    } else {
      if (placed === valid) {
        zone.style.borderColor = "lime";
        correctCount++;
      } else {
        zone.style.borderColor = "red";
      }
    }
  });

  showPBQScore("Troubleshooting", correctCount, total);
}

// -------------------------------
// Shared PBQ Scoring
// -------------------------------
function showPBQScore(type, correctCount, total) {
  const percent = Math.round((correctCount / total) * 100);

  resultsEl.innerHTML = `
    <p>${type} PBQ Score: ${correctCount}/${total} (${percent}%)</p>
    <button onclick="retryPBQ()">Retry</button>
  `;

  lockPBQ();
}
