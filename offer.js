const MAX_SEATS = 6;
let seats = 1;
let repeat = "No";
let editingId = null;

const startInput = document.getElementById("start");
const destInput = document.getElementById("destination");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const costInput = document.getElementById("cost");
const seatCount = document.getElementById("seatCount");
const publishBtn = document.getElementById("publishBtn");
const message = document.getElementById("offerMessage");

function setSeats(value) {
  seats = value;
  seatCount.textContent = seats;
}

document.getElementById("minusSeat").addEventListener("click", function () {
  if (seats > 1) setSeats(seats - 1);
  else showMessage("A ride needs at least 1 seat (allowed: 1–" + MAX_SEATS + ").", "error");
});
document.getElementById("plusSeat").addEventListener("click", function () {
  if (seats < MAX_SEATS) setSeats(seats + 1);
  else showMessage("Maximum is " + MAX_SEATS + " seats (allowed: 1–" + MAX_SEATS + ").", "error");
});

function setRepeat(value) {
  repeat = value;
  document.querySelectorAll("#repeatChips .chip").forEach(function (chip) {
    chip.classList.toggle("selected", chip.dataset.repeat === value);
  });
  document.getElementById("repeatNote").classList.toggle("hidden", value !== "Weekly");
}

document.querySelectorAll("#repeatChips .chip").forEach(function (chip) {
  chip.addEventListener("click", () => setRepeat(chip.dataset.repeat));
});

const today = todayISO();
dateInput.min = today;

function readForm() {
  return {
    from: startInput.value.trim(),
    to: destInput.value.trim(),
    date: dateInput.value,
    time: timeInput.value,
    cost: costInput.value === "" ? NaN : Number(costInput.value)
  };
}

function checkForm(ride) {
  const okFrom = markField(startInput, ride.from !== "");
  const okTo = markField(destInput, ride.to !== "");
  const okDate = markField(dateInput, ride.date !== "" && ride.date >= today);
  const okTime = markField(timeInput, ride.time !== "");
  const okCost = markField(costInput, !isNaN(ride.cost) && ride.cost >= 0);

  if (!okFrom || !okTo) return "Enter a starting point and a destination (marked in red).";
  if (ride.from.toLowerCase() === ride.to.toLowerCase()) {
    markField(destInput, false);
    return "Start and destination must be different.";
  }
  if (!okDate) return "Choose a date that is today or later.";
  if (!okTime) return "Choose a departure time.";
  if (!okCost) return "Enter a cost contribution in EGP (0 or more).";
  return "";
}

function showMessage(text, type) {
  message.innerHTML = text;
  message.className = "message " + type;
}

document.getElementById("previewBtn").addEventListener("click", function () {
  const ride = readForm();
  const problem = checkForm(ride);
  if (problem) { showMessage(problem, "error"); return; }

  message.classList.add("hidden");
  document.getElementById("previewCard").classList.remove("hidden");
  document.getElementById("previewText").innerHTML =
    '<div class="route">' + escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to) + '</div>' +
    '<div class="meta"><span>📅 ' + formatDate(ride.date) + '</span><span>🕗 ' + formatTime(ride.time) + '</span>' +
    '<span>💺 ' + seats + ' seat(s)</span><span>💵 EGP ' + ride.cost + ' / seat</span><span>🔁 ' + repeat + '</span></div>';

  showRouteMap("previewMap", "previewInfo", ride.from, ride.to);
  document.getElementById("previewCard").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("offerForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const ride = readForm();
  const problem = checkForm(ride);
  if (problem) { showMessage(problem, "error"); return; }

  const myRides = load("rt_myRides", []);

  if (editingId === null) {
    const profile = load("rt_profile", null);
    myRides.push({
      id: Date.now(),
      driver: profile ? profile.name + " (you)" : "You",
      from: ride.from, to: ride.to, date: ride.date, time: ride.time,
      seats: seats, cost: ride.cost, rating: 5.0, car: "Your car",
      repeat: repeat, status: "Open"
    });
    showMessage('✓ Ride published! It now appears on <a href="find.html">Find a ride</a>.', "success");
  } else {
    const existing = myRides.find(r => r.id === editingId);
    Object.assign(existing, { from: ride.from, to: ride.to, date: ride.date, time: ride.time,
                              seats: seats, cost: ride.cost, repeat: repeat });
    showMessage('✓ Changes saved. <a href="booking.html?id=' + editingId + '">See ride details</a>.', "success");
  }

  save("rt_myRides", myRides);
  resetForm();
  showMyRides();
});

function resetForm() {
  document.getElementById("offerForm").reset();
  setSeats(1);
  setRepeat("No");
  editingId = null;
  publishBtn.textContent = "Publish ride";
  document.getElementById("cancelEditBtn").classList.add("hidden");
}

document.getElementById("cancelEditBtn").addEventListener("click", function () {
  resetForm();
  message.classList.add("hidden");
});

function editRide(id) {
  const ride = load("rt_myRides", []).find(r => r.id === id);
  startInput.value = ride.from;
  destInput.value = ride.to;
  dateInput.value = ride.date;
  timeInput.value = ride.time;
  costInput.value = ride.cost;
  setSeats(ride.seats);
  setRepeat(ride.repeat || "No");
  editingId = id;
  publishBtn.textContent = "Save changes";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  showMessage("Editing your ride — change the details and press Save changes.", "info");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelRide(id) {
  const myRides = load("rt_myRides", []);
  myRides.find(r => r.id === id).status = "Cancelled";
  save("rt_myRides", myRides);
  showMyRides();
}

function showMyRides() {
  const list = document.getElementById("myRidesList");
  const myRides = load("rt_myRides", []);

  if (myRides.length === 0) {
    list.innerHTML = '<p class="empty">You haven\'t published any rides yet.</p>';
    return;
  }

  list.innerHTML = "";
  myRides.forEach(function (ride) {
    const cancelled = ride.status === "Cancelled";
    list.innerHTML +=
      '<div class="card hoverable row between">' +
        '<div><div class="route">' + escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to) + '</div>' +
        '<div class="meta" style="margin-bottom:0"><span>' + formatDate(ride.date) + ' · ' + formatTime(ride.time) + '</span>' +
        '<span>' + ride.seats + ' seat(s)</span><span>EGP ' + ride.cost + '</span>' +
        '<span class="badge ' + (cancelled ? 'declined' : 'accepted') + '">' + (cancelled ? 'Cancelled' : 'Open') + '</span></div></div>' +
        (cancelled ? '' :
          '<div class="row">' +
            '<button class="btn btn-outline btn-small" data-edit="' + ride.id + '">Edit</button>' +
            '<button class="btn btn-danger btn-small" data-cancel="' + ride.id + '">Cancel ride</button>' +
          '</div>') +
      '</div>';
  });

  list.querySelectorAll("[data-edit]").forEach(button =>
    button.addEventListener("click", () => editRide(Number(button.dataset.edit))));
  list.querySelectorAll("[data-cancel]").forEach(button =>
    button.addEventListener("click", () => cancelRide(Number(button.dataset.cancel))));
}

showMyRides();
