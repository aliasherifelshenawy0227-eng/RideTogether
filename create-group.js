const nameInput = document.getElementById("groupName");
const fromInput = document.getElementById("from");
const toInput = document.getElementById("to");
const timeInput = document.getElementById("time");
const maxInput = document.getElementById("maxMembers");
const descInput = document.getElementById("description");
const dayChips = document.querySelectorAll("#dayChips .chip");
const message = document.getElementById("groupMessage");

function getSelectedDays() {
  return Array.from(dayChips)
    .filter(chip => chip.classList.contains("selected"))
    .map(chip => chip.dataset.day);
}

function updatePreview() {
  document.getElementById("maxValue").textContent = maxInput.value;
  const days = getSelectedDays();

  document.getElementById("preview").innerHTML =
    '<div class="row between"><h3>' + escapeHTML(nameInput.value || "Your group name") + '</h3>' +
    '<span class="badge accepted">Open</span></div>' +
    '<div class="route">' + escapeHTML(fromInput.value || "From") + '<span class="arrow">→</span>' +
    escapeHTML(toInput.value || "To") + '</div>' +
    '<div class="meta"><span>📅 ' + (days.length ? days.join(", ") : "No days yet") + '</span>' +
    '<span>🕗 ' + (timeInput.value ? formatTime(timeInput.value) : "--:--") + '</span>' +
    '<span>👥 1 / ' + maxInput.value + ' members</span></div>' +
    '<p class="muted">' + escapeHTML(descInput.value || "No description.") + '</p>';
}

[nameInput, fromInput, toInput, timeInput, maxInput, descInput].forEach(function (input) {
  input.addEventListener("input", updatePreview);
});

dayChips.forEach(function (chip) {
  chip.addEventListener("click", function () {
    chip.classList.toggle("selected");
    updatePreview();
  });
});

function showMessage(text, type) {
  message.innerHTML = text;
  message.className = "message " + type;
}

document.getElementById("groupForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const from = fromInput.value.trim();
  const to = toInput.value.trim();
  const days = getSelectedDays();

  const okName = markField(nameInput, nameInput.value.trim().length >= 3);
  const okFrom = markField(fromInput, from !== "");
  const okTo = markField(toInput, to !== "");
  const okTime = markField(timeInput, timeInput.value !== "");

  if (!okName) return showMessage("Give the group a name (at least 3 letters).", "error");
  if (!okFrom || !okTo) return showMessage("Enter where the group starts and where it goes.", "error");
  if (from.toLowerCase() === to.toLowerCase()) {
    markField(toInput, false);
    return showMessage("Start and destination can't be the same place.", "error");
  }
  if (days.length === 0) return showMessage("Select at least one day for the group to repeat on.", "error");
  if (!okTime) return showMessage("Choose a departure time.", "error");

  const id = Date.now();
  const created = load("rt_createdGroups", []);
  created.push({
    id: id, name: nameInput.value.trim(), from: from, to: to, days: days,
    time: timeInput.value, members: 0, maxMembers: Number(maxInput.value),
    description: descInput.value.trim()
  });
  save("rt_createdGroups", created);

  const myIds = getMyGroupIds();
  myIds.push(id);
  save("rt_myGroups", myIds);

  showMessage('✓ Group created! See it under “My groups” on the <a href="groups.html">Groups page</a>.', "success");
  this.reset();
  dayChips.forEach(chip => chip.classList.remove("selected"));
  updatePreview();
});

updatePreview();
