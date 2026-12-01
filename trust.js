document.querySelectorAll(".tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("tab-" + tab.dataset.tab).classList.add("active");
  });
});

const bookings = load("rt_bookings", []);
const lastBooking = bookings[bookings.length - 1];
const ride = lastBooking ? getRideById(lastBooking.rideId) : null;

const noTrip = '<p class="empty">No trip information available yet. ' +
               '<a href="find.html">Book a ride</a> to see its details here.</p>';

if (!ride) {
  document.getElementById("tripSummary").innerHTML = noTrip;
  document.getElementById("driverProfile").innerHTML = noTrip;
  document.getElementById("shareBtn").disabled = true;
} else {
  document.getElementById("tripSummary").innerHTML =
    '<p class="muted">Before the trip: review the route, time and confirmed participants.</p>' +
    '<div class="route" style="margin-top:.6rem">' + escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to) + '</div>' +
    '<div class="meta"><span>📅 ' + formatDate(ride.date) + '</span><span>🕗 ' + formatTime(ride.time) + '</span>' +
    '<span>💺 ' + lastBooking.seats + ' seat(s)</span>' +
    '<span class="badge ' + lastBooking.status.toLowerCase() + '">' + lastBooking.status + '</span></div>' +
    '<a class="muted" href="booking.html?id=' + ride.id + '">Open booking details</a>';

  document.getElementById("driverProfile").innerHTML =
    '<div class="row"><div class="avatar big">' + initials(ride.driver) + '</div>' +
    '<div><h3>' + escapeHTML(ride.driver) + '</h3>' +
    '<p>⭐ ' + ride.rating.toFixed(1) + ' / 5 rating</p>' +
    '<p class="muted">🚗 ' + escapeHTML(ride.car) + '</p>' +
    '<p class="muted">✔ Phone number verified</p></div></div>';
}

document.getElementById("shareBtn").addEventListener("click", function () {
  const text = "I'm riding with " + ride.driver + " (" + ride.car + ") from " + ride.from +
               " to " + ride.to + " on " + formatDate(ride.date) + " at " + formatTime(ride.time) + ". — RideTogether";
  const box = document.getElementById("shareMessage");

  navigator.clipboard.writeText(text)
    .then(function () {
      box.textContent = "✓ Copied! Paste it to a friend or family member: “" + text + "”";
    })
    .catch(function () {
      box.textContent = "Copy this and send it to someone you trust: “" + text + "”";
    })
    .finally(function () {
      box.classList.remove("hidden");
    });
});

document.getElementById("helpBtn").addEventListener("click", function () {
  document.getElementById("helpBox").classList.toggle("hidden");
});

const STEPS = ["Confirmed", "Driver on the way", "In trip", "Arrived"];
let stepIndex = load("rt_tripStep", 0);

function showSteps() {
  document.getElementById("steps").innerHTML = STEPS.map(function (name, i) {
    return '<div class="step ' + (i <= stepIndex ? "done" : "") + '">' +
           '<div class="dot">' + (i <= stepIndex ? "✓" : i + 1) + '</div>' + name + '</div>';
  }).join("");
  document.getElementById("statusText").textContent = "Current status: " + STEPS[stepIndex];
  document.getElementById("nextStatusBtn").disabled = stepIndex === STEPS.length - 1;
  save("rt_tripStep", stepIndex);
}

document.getElementById("nextStatusBtn").addEventListener("click", function () {
  if (stepIndex < STEPS.length - 1) stepIndex++;
  showSteps();
});
document.getElementById("resetStatusBtn").addEventListener("click", function () {
  stepIndex = 0;
  showSteps();
});
showSteps();

const category = document.getElementById("category");
const description = document.getElementById("description");
const reportMessage = document.getElementById("reportMessage");

description.addEventListener("input", function () {
  document.getElementById("charCount").textContent = "(" + description.value.length + " / 300)";
});

document.getElementById("reportForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const okCategory = markField(category, category.value !== "");
  const okText = markField(description, description.value.trim().length >= 10);

  if (!okCategory || !okText) {
    reportMessage.textContent = "Choose a category and describe what happened (at least 10 characters).";
    reportMessage.className = "message error";
    return;
  }

  const reports = load("rt_reports", []);
  const reference = "RT-" + String(Date.now()).slice(-6);
  reports.push({ ref: reference, category: category.value, text: description.value.trim() });
  save("rt_reports", reports);

  reportMessage.textContent = "✓ Report received. Reference number: " + reference + ". Our team will review it.";
  reportMessage.className = "message success";
  this.reset();
  document.getElementById("charCount").textContent = "(0 / 300)";
  showReports();
});

function showReports() {
  const reports = load("rt_reports", []);
  document.getElementById("reportList").innerHTML = reports.length === 0 ? "" :
    '<h3>My reports</h3>' + reports.map(r =>
      '<div class="card"><span class="badge pending">Under review</span> <strong>' + r.ref + '</strong> · ' +
      escapeHTML(r.category) + '<p class="muted">' + escapeHTML(r.text) + '</p></div>').join("");
}
showReports();
