/* ==========================================================
   booking.js — Seat request & booking details (Jana Ahmed 19002978)
   PD1 user stories: request a seat, driver accepts or declines
   ========================================================== */

// ---------- 1. Which ride? Read ?id= from the link ----------
const params = new URLSearchParams(location.search);
const bookings = load("rt_bookings", []);
let ride;

if (params.get("id")) {
  ride = getRideById(params.get("id"));           // may be undefined if the id is wrong
} else if (bookings.length > 0) {
  ride = getRideById(bookings[bookings.length - 1].rideId);   // my latest booking
} else {
  ride = getOpenRides()[0];                        // otherwise show the first ride
}

// PD1: if the ride doesn't exist or is cancelled, show a clear unavailable state
if (!ride || ride.status === "Cancelled") {
  document.getElementById("bookingContent").classList.add("hidden");
  document.getElementById("unavailable").classList.remove("hidden");
} else {
  showRide();
}

function showRide() {
  // ---------- 2. Fill in the page ----------
  document.getElementById("driverCard").innerHTML =
    '<div class="avatar big">' + initials(ride.driver) + '</div>' +
    '<div><h2 style="margin:0">' + escapeHTML(ride.driver) + '</h2>' +
    '<p class="muted">⭐ ' + ride.rating.toFixed(1) + ' rating · ' + escapeHTML(ride.car) + '</p></div>';

  document.getElementById("routeText").innerHTML =
    escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to);

  // LIVE API: draw the real route on the map
  showRouteMap("routeMap", "routeInfo", ride.from, ride.to);

  // LIVE API #2: weather at the pickup point for the departure time
  showWeather(ride);

  const seatsWanted = document.getElementById("seatsWanted");
  const requestBtn = document.getElementById("requestBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const statusBox = document.getElementById("statusBox");
  const statusBadge = document.getElementById("statusBadge");
  const message = document.getElementById("bookingMessage");

  function showMessage(text, type) {
    message.innerHTML = text;
    message.className = "message " + type;
  }

  // ---------- 3. Date, seats left, dropdown and total price ----------
  function updateSeatInfo() {
    const left = getSeatsLeft(ride);
    document.getElementById("rideMeta").innerHTML =
      '<span>📅 ' + formatDate(ride.date) + '</span><span>🕗 Departure ' + formatTime(ride.time) + '</span>' +
      '<span>💺 <strong id="seatsLeft">' + left + '</strong> of ' + ride.seats + ' seat(s) left</span>' +
      '<span>💵 EGP ' + ride.cost + ' per seat</span>';

    // dropdown: 1 .. seats left (keep the chosen value if possible)
    const chosen = Number(seatsWanted.value) || 1;
    seatsWanted.innerHTML = "";
    for (let i = 1; i <= Math.max(left, 1); i++) {
      seatsWanted.innerHTML += '<option value="' + i + '">' + i + '</option>';
    }
    seatsWanted.value = Math.min(chosen, Math.max(left, 1));
    updateTotal();
  }

  function updateTotal() {
    document.getElementById("total").textContent = "EGP " + (ride.cost * Number(seatsWanted.value));
  }
  seatsWanted.addEventListener("change", updateTotal);

  // ---------- 4. Request status ----------
  function getMyBooking() {
    return load("rt_bookings", []).find(b => b.rideId === ride.id);
  }

  function setStatus(status) {
    const all = load("rt_bookings", []);
    all.find(b => b.rideId === ride.id).status = status;
    save("rt_bookings", all);
  }

  // Show the right buttons for the current status
  function showStatus() {
    updateSeatInfo();
    const booking = getMyBooking();

    if (!booking) {
      statusBox.classList.add("hidden");
      cancelBtn.classList.add("hidden");
      requestBtn.classList.remove("hidden");
      // PD1: can only request when at least one seat is left
      const full = getSeatsLeft(ride) < 1;
      requestBtn.disabled = full;
      seatsWanted.disabled = full;
      if (full) showMessage("This ride is full. <a href='find.html'>Find another ride</a>.", "error");
      return;
    }

    requestBtn.classList.add("hidden");
    cancelBtn.classList.remove("hidden");
    statusBox.classList.remove("hidden");
    seatsWanted.innerHTML = '<option>' + booking.seats + '</option>';
    seatsWanted.disabled = true;
    updateTotal();

    statusBadge.textContent = booking.status;
    statusBadge.className = "badge " + booking.status.toLowerCase();
    // driver buttons only make sense while the request is pending
    document.getElementById("driverActions").classList.toggle("hidden", booking.status !== "Pending");
    document.getElementById("nextStep").classList.toggle("hidden", booking.status !== "Accepted");
  }

  requestBtn.addEventListener("click", function () {
    if (getSeatsLeft(ride) < 1) {
      showMessage("Sorry, this ride has no seats left.", "error");
      return;
    }
    const all = load("rt_bookings", []);
    all.push({ rideId: ride.id, seats: Number(seatsWanted.value), status: "Pending" });
    save("rt_bookings", all);
    showMessage("Request sent. The driver will accept or decline it.", "info");
    showStatus();
  });

  cancelBtn.addEventListener("click", function () {
    const booking = getMyBooking();
    if (booking.status === "Accepted") releaseSeats(ride.id, booking.seats);  // give seats back
    save("rt_bookings", load("rt_bookings", []).filter(b => b.rideId !== ride.id));
    showMessage("Your request was cancelled.", "info");
    showStatus();
  });

  // Driver accepts -> seats are taken (PD1: seat count goes down)
  document.getElementById("acceptBtn").addEventListener("click", function () {
    const booking = getMyBooking();
    if (getSeatsLeft(ride) < booking.seats) {
      showMessage("Can't accept: the ride is full (not enough seats left).", "error");
      return;
    }
    takeSeats(ride.id, booking.seats);
    setStatus("Accepted");
    showMessage("✓ Accepted. Seats left went down by " + booking.seats + ".", "success");
    showStatus();
  });

  // Driver declines -> seat count does NOT change
  document.getElementById("declineBtn").addEventListener("click", function () {
    setStatus("Declined");
    showMessage("The driver declined. Seats left did not change.", "error");
    showStatus();
  });

  showStatus();

  // Came from "Request seat" on Find a ride -> jump to the request section
  if (params.get("request") === "1") {
    document.getElementById("requestSection").scrollIntoView({ behavior: "smooth" });
  }
}
