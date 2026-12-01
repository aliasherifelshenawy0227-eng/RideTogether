/* ==========================================================
   map.js — LIVE API (Lab 10)
   Uses three free public services (no API key needed):
   1) Esri street map tiles   -> draws the map (no key)
   2) Nominatim (OpenStreetMap)-> turns a place name into coordinates
   3) OSRM routing             -> real driving route, distance and time
   Used by: booking.html, offer.html and find.html
   ========================================================== */

let currentMap = null;   // we keep the map so we can replace it later
let drawNumber = 0;      // counts map requests, so only the newest one draws

// Turn a place name ("Maadi") into [latitude, longitude]
async function findPlace(name) {
  name = normalizePlace(name);                 // "Tagamo3" -> "New Cairo"
  const key = name.toLowerCase();
  if (PLACES[key]) return PLACES[key];        // known place -> no API call needed

  // Unknown place -> ask OpenStreetMap (Nominatim) live
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=eg&q="
              + encodeURIComponent(name + ", Cairo");
  const response = await fetch(url);
  const results = await response.json();

  if (results.length === 0) {
    throw new Error("Could not find \"" + name + "\" on the map.");
  }
  return [parseFloat(results[0].lat), parseFloat(results[0].lon)];
}

// Ask the OSRM routing service for the real driving route between two points
async function getRoute(start, end) {
  // OSRM wants longitude,latitude (the opposite order!)
  const url = "https://router.project-osrm.org/route/v1/driving/"
            + start[1] + "," + start[0] + ";" + end[1] + "," + end[0]
            + "?overview=full&geometries=geojson";
  const response = await fetch(url);
  const data = await response.json();

  if (data.code !== "Ok") throw new Error("No driving route found.");

  const route = data.routes[0];
  return {
    // flip back to [lat, lng] for Leaflet
    points: route.geometry.coordinates.map(c => [c[1], c[0]]),
    km: route.distance / 1000,
    minutes: route.duration / 60
  };
}

/* Draw the route on the page.
   mapId  = id of the <div> that holds the map
   infoId = id of the element where distance/time is written */
async function showRouteMap(mapId, infoId, fromName, toName) {
  const info = document.getElementById(infoId);
  info.textContent = "Loading live route from OpenStreetMap…";
  const myNumber = ++drawNumber;   // if the user changes the route while we wait, this becomes "old"

  // the Leaflet map library comes from the internet; stop nicely if it didn't load
  if (typeof L === "undefined") {
    info.textContent = "⚠️ The map could not load. Check your internet connection and refresh the page.";
    return null;
  }

  try {
    const start = await findPlace(fromName);
    const end = await findPlace(toName);
    if (myNumber !== drawNumber) return null;   // a newer route was asked for: stop

    // remove the old map if we already drew one
    if (currentMap) {
      currentMap.remove();
      currentMap = null;
    }

    currentMap = L.map(mapId).setView(start, 12);
    // Map pictures (tiles): Esri's free street map (no API key, non-commercial use).
    // Note: Esri wants {y} before {x} in the link.
    // (OpenStreetMap's own tiles block pages opened from your own computer,
    //  and CARTO's tiles now need an API key.)
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 19,
      attribution: "Tiles &copy; Esri · Route &copy; OpenStreetMap contributors, OSRM"
    }).addTo(currentMap);

    L.marker(start).addTo(currentMap).bindPopup("Start: " + escapeHTML(fromName));
    L.marker(end).addTo(currentMap).bindPopup("End: " + escapeHTML(toName));

    try {
      const route = await getRoute(start, end);
      if (myNumber !== drawNumber) return null;   // a newer route was asked for: stop
      const line = L.polyline(route.points, { color: "#1f9d6b", weight: 5 }).addTo(currentMap);
      currentMap.fitBounds(line.getBounds(), { padding: [30, 30] });
      info.innerHTML = "🛣️ Driving distance: <strong>" + route.km.toFixed(1) + " km</strong> · "
                     + "⏱️ About <strong>" + Math.round(route.minutes) + " min</strong> without traffic "
                     + "<span class='muted'>(live from OSRM)</span>";
      return route;
    } catch (routeError) {
      if (myNumber !== drawNumber) return null;
      // routing failed -> still show a straight line so the page is useful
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
