const profile = load("rt_profile", null);
if (profile && profile.name) {
  const firstName = profile.name.split(" ")[0];
  document.getElementById("greeting").textContent = "Welcome back, " + firstName + "!";
}

const fromInput = document.getElementById("from");
const toInput = document.getElementById("to");

document.getElementById("swapBtn").addEventListener("click", function () {
  const temp = fromInput.value;
  fromInput.value = toInput.value;
  toInput.value = temp;
});

document.getElementById("searchForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const message = document.getElementById("searchMessage");
  const from = fromInput.value.trim();
  const to = toInput.value.trim();

  if (from !== "" && from.toLowerCase() === to.toLowerCase()) {
    message.textContent = "Start and destination can't be the same place.";
    message.classList.remove("hidden");
    return;
  }

  const params = new URLSearchParams({ from: from, to: to, date: document.getElementById("date").value });
  location.href = "find.html?" + params.toString();
});

const bookings = load("rt_bookings", []);
const tripsList = document.getElementById("tripsList");

if (bookings.length === 0) {
  tripsList.innerHTML = '<p class="empty">No trips yet. <a href="find.html">Find a ride</a></p>';
} else {
  bookings.forEach(function (booking) {
    const ride = getRideById(booking.rideId);
    if (!ride) return;
    tripsList.innerHTML +=
      '<div class="card hoverable">' +
        '<div class="route">' + escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to) + '</div>' +
        '<div class="meta"><span>📅 ' + formatDate(ride.date) + '</span><span>🕗 ' + formatTime(ride.time) + '</span>' +
        '<span>Driver: ' + escapeHTML(ride.driver) + '</span></div>' +
        '<span class="badge ' + booking.status.toLowerCase() + '">' + booking.status + '</span> ' +
        '<a class="muted" href="booking.html?id=' + ride.id + '">Details</a>' +
      '</div>';
  });
}

const myGroupIds = getMyGroupIds();
const groupsList = document.getElementById("groupsList");
const myGroups = getAllGroups().filter(group => myGroupIds.includes(group.id));

if (myGroups.length === 0) {
  groupsList.innerHTML = '<p class="empty">You haven\'t joined a group. <a href="groups.html">Browse groups</a></p>';
} else {
  myGroups.forEach(function (group) {
    groupsList.innerHTML +=
      '<div class="card hoverable">' +
        '<h3>' + escapeHTML(group.name) + '</h3>' +
        '<div class="meta"><span>' + group.days.join(", ") + '</span><span>🕗 ' + formatTime(group.time) + '</span>' +
        '<span>👥 ' + getMemberCount(group) + ' members</span></div>' +
      '</div>';
  });
}
