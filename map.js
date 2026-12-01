let currentMap = null;
let drawNumber = 0;

async function findPlace(name) {
  name = normalizePlace(name);
  const key = name.toLowerCase();
  if (PLACES[key]) return PLACES[key];

  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=eg&q="
              + encodeURIComponent(name + ", Cairo");
  const response = await fetch(url);
  const results = await response.json();

  if (results.length === 0) {
    throw new Error("Could not find \"" + name + "\" on the map.");
  }
  return [parseFloat(results[0].lat), parseFloat(results[0].lon)];
}

async function getRoute(start, end) {

  const url = "https://router.project-osrm.org/route/v1/driving/"
            + start[1] + "," + start[0] + ";" + end[1] + "," + end[0]
            + "?overview=full&geometries=geojson";
  const response = await fetch(url);
  const data = await response.json();

  if (data.code !== "Ok") throw new Error("No driving route found.");

  const route = data.routes[0];
  return {

    points: route.geometry.coordinates.map(c => [c[1], c[0]]),
    km: route.distance / 1000,
    minutes: route.duration / 60
  };
}

async function showRouteMap(mapId, infoId, fromName, toName) {
  const info = document.getElementById(infoId);
  info.textContent = "Loading live route from OpenStreetMap…";
  const myNumber = ++drawNumber;

  if (typeof L === "undefined") {
    info.textContent = "⚠️ The map could not load. Check your internet connection and refresh the page.";
    return null;
  }

  try {
    const start = await findPlace(fromName);
    const end = await findPlace(toName);
    if (myNumber !== drawNumber) return null;

    if (currentMap) {
      currentMap.remove();
      currentMap = null;
    }

    currentMap = L.map(mapId).setView(start, 12);

    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 19,
      attribution: "Tiles &copy; Esri · Route &copy; OpenStreetMap contributors, OSRM"
    }).addTo(currentMap);

    L.marker(start).addTo(currentMap).bindPopup("Start: " + escapeHTML(fromName));
    L.marker(end).addTo(currentMap).bindPopup("End: " + escapeHTML(toName));

    try {
      const route = await getRoute(start, end);
      if (myNumber !== drawNumber) return null;
      const line = L.polyline(route.points, { color: "#1f9d6b", weight: 5 }).addTo(currentMap);
      currentMap.fitBounds(line.getBounds(), { padding: [30, 30] });
      info.innerHTML = "🛣️ Driving distance: <strong>" + route.km.toFixed(1) + " km</strong> · "
                     + "⏱️ About <strong>" + Math.round(route.minutes) + " min</strong> without traffic "
                     + "<span class='muted'>(live from OSRM)</span>";
      return route;
    } catch (routeError) {
      if (myNumber !== drawNumber) return null;

      const line = L.polyline([start, end], { color: "#1f9d6b", dashArray: "6 8" }).addTo(currentMap);
      currentMap.fitBounds(line.getBounds(), { padding: [30, 30] });
      info.textContent = "Showing a straight line — the live routing service did not answer.";
      return null;
    }
  } catch (error) {
    if (myNumber !== drawNumber) return null;
    info.textContent = "⚠️ " + error.message + " Check the place name or your internet connection.";
    return null;
  }
}
