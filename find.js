const fromInput = document.getElementById("from");
const toInput = document.getElementById("to");
const dateInput = document.getElementById("date");
const timeFilter = document.getElementById("timeFilter");
const seatsFilter = document.getElementById("seatsFilter");
const costFilter = document.getElementById("costFilter");

const params = new URLSearchParams(location.search);
fromInput.value = params.get("from") || "";
toInput.value = params.get("to") || "";
dateInput.value = params.get("date") || "";

function matchesTime(ride, choice) {
  const hour = Number(ride.time.split(":")[0]);
  if (choice === "morning") return hour < 12;
  if (choice === "afternoon") return hour >= 12 && hour < 17;
  if (choice === "evening") return hour >= 17;
  return true;
}

function showResults() {

  const from = normalizePlace(fromInput.value).toLowerCase();
  const to = normalizePlace(toInput.value).toLowerCase();
  const maxCost = Number(costFilter.value);
  document.getElementById("costValue").textContent = "EGP " + maxCost;

  document.getElementById("hint").classList.toggle("hidden", from !== "" && to !== "");

  const rides = getOpenRides().filter(function (ride) {
    return ride.from.toLowerCase().includes(from)
        && ride.to.toLowerCase().includes(to)
        && (dateInput.value === "" || ride.date === dateInput.value)
        && matchesTime(ride, timeFilter.value)
        && getSeatsLeft(ride) >= Number(seatsFilter.value)
        && ride.cost <= maxCost;
  });

  document.getElementById("resultCount").textContent = rides.length + " ride(s) found";
  const results = document.getElementById("results");

  if (rides.length === 0) {
    results.innerHTML = '<p class="empty"><strong>No matching rides found.</strong><br>Edit your search, ' +
                        'press "Clear search", or <a href="offer.html">offer this ride yourself</a>.</p>';
    return;
  }

  results.innerHTML = "";
  rides.forEach(function (ride) {
    results.innerHTML +=
      '<div class="card hoverable">' +
        '<div class="row">' +
          '<div class="avatar">' + initials(ride.driver) + '</div>' +
          '<div><strong>' + escapeHTML(ride.driver) + '</strong><div class="muted">⭐ ' + ride.rating.toFixed(1) + ' · ' + escapeHTML(ride.car) + '</div></div>' +
        '</div>' +
        '<div class="route" style="margin-top:.8rem">' + escapeHTML(ride.from) + '<span class="arrow">→</span>' + escapeHTML(ride.to) + '</div>' +
        '<div class="meta"><span>📅 ' + formatDate(ride.date) + '</span><span>🕗 ' + formatTime(ride.time) + '</span>' +
        '<span>💺 ' + getSeatsLeft(ride) + ' seat(s) left</span><span>💵 EGP ' + ride.cost + '</span></div>' +
        '<div class="row">' +
          '<a class="btn btn-outline btn-small" href="booking.html?id=' + ride.id + '">View details</a>' +
          '<a class="btn btn-small" href="booking.html?id=' + ride.id + '&request=1">Request seat</a>' +
        '</div>' +
      '</div>';
  });
}

let mapTimer = null;
let shownRoute = "";

function updateMap() {
  const from = fromInput.value.trim();
  const to = toInput.value.trim();
  const mapCard = document.getElementById("mapCard");

  if (from === "" || to === "" || normalizePlace(from).toLowerCase() === normalizePlace(to).toLowerCase()) {
    mapCard.classList.add("hidden");
    shownRoute = "";
    return;
  }

  const route = normalizePlace(from).toLowerCase() + "|" + normalizePlace(to).toLowerCase();
  if (route === shownRoute) return;
  shownRoute = route;

  mapCard.classList.remove("hidden");
  showRouteMap("findMap", "findMapInfo", from, to);
}

function updateMapSoon() {
  clearTimeout(mapTimer);
  mapTimer = setTimeout(updateMap, 800);
}

fromInput.addEventListener("input", updateMapSoon);
toInput.addEventListener("input", updateMapSoon);

[fromInput, toInput, dateInput, timeFilter, seatsFilter, costFilter].forEach(function (element) {
  element.addEventListener("input", showResults);
});

document.getElementById("clearBtn").addEventListener("click", function () {
  fromInput.value = ""; toInput.value = ""; dateInput.value = "";
  timeFilter.value = "any"; seatsFilter.value = "1"; costFilter.value = 250;
  showResults();
  updateMap();
});

showResults();
updateMap();
