/* ==========================================================
   weather.js — LIVE API #2: weather at departure (Jana Ahmed 19002978)
   Uses Open-Meteo (free, no API key): https://open-meteo.com
   Shows the forecast at the pickup point for the ride's date & time,
   plus a tip that changes with the weather.
   Used by: booking.html
   ========================================================== */

// Open-Meteo sends a number "weather code". We turn it into words + an emoji.
function describeWeather(code) {
  if (code === 0) return { text: "Clear sky", icon: "☀️" };
  if (code <= 3) return { text: "Partly cloudy", icon: "⛅" };
  if (code === 45 || code === 48) return { text: "Foggy", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "Rain", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Snow", icon: "❄️" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", icon: "🌧️" };
  if (code >= 95) return { text: "Thunderstorm", icon: "⛈️" };
  return { text: "Unknown", icon: "🌡️" };
}

// The page reacts to the weather: a different tip for each case
function weatherTip(temp, rainChance, code) {
  if (rainChance >= 50 || (code >= 51 && code <= 82) || code >= 95) {
    return { text: "🌧️ Rain expected — traffic will be slower. Leave extra time and wait somewhere covered.", type: "error" };
  }
  if (code === 45 || code === 48) {
    return { text: "🌫️ Fog expected — the driver may go slower than usual.", type: "info" };
  }
  if (temp >= 35) {
    return { text: "🥵 Very hot — bring water and wait in the shade until your driver arrives.", type: "error" };
  }
  if (temp <= 12) {
    return { text: "🧥 Cold morning — take a jacket for the pickup wait.", type: "info" };
  }
  return { text: "😊 Good weather for the ride!", type: "success" };
}

// Main function: called from booking.js with the ride
async function showWeather(ride) {
  const box = document.getElementById("weatherBox");
  box.innerHTML = '<p class="muted">Loading the live forecast…</p>';

  // Open-Meteo only forecasts about 2 weeks ahead
  // how many days from today until the ride (both dates at midnight, Cairo time)
  const today = new Date(todayISO() + "T00:00");
  const daysAhead = Math.round((new Date(ride.date + "T00:00") - today) / (1000 * 60 * 60 * 24));
  if (daysAhead < 0) {
    box.innerHTML = '<p class="empty">This trip date has already passed.</p>';
    return;
  }
  if (daysAhead > 15) {
    box.innerHTML = '<p class="empty">The forecast for ' + formatDate(ride.date) +
                    ' isn\'t available yet. Check again closer to the trip (up to 2 weeks before).</p>';
    return;
  }

  try {
    const place = await findPlace(ride.from);     // [latitude, longitude] (from map.js)
    const url = "https://api.open-meteo.com/v1/forecast"
              + "?latitude=" + place[0] + "&longitude=" + place[1]
              + "&hourly=temperature_2m,precipitation_probability,weather_code"
              + "&timezone=Africa%2FCairo"
              + "&start_date=" + ride.date + "&end_date=" + ride.date;

    const response = await fetch(url);
    if (!response.ok) throw new Error("The weather service did not answer.");
    const data = await response.json();

    // The answer has one value per hour; find the hour of departure
    const hour = ride.time.split(":")[0] + ":00";        // "08:45" -> "08:00"
    const index = data.hourly.time.indexOf(ride.date + "T" + hour);
    if (index === -1) throw new Error("No forecast for that hour.");

    const temp = Math.round(data.hourly.temperature_2m[index]);
    const rainChance = data.hourly.precipitation_probability[index] ?? 0;
    const code = data.hourly.weather_code[index];
    const weather = describeWeather(code);
    const tip = weatherTip(temp, rainChance, code);

    box.innerHTML =
      '<div class="row">' +
        '<div style="font-size:3rem; line-height:1">' + weather.icon + '</div>' +
        '<div>' +
          '<div style="font-size:1.8rem; font-weight:800">' + temp + '°C</div>' +
          '<div>' + weather.text + ' · 💧 ' + rainChance + '% chance of rain</div>' +
          '<div class="muted">' + escapeHTML(ride.from) + ' · ' + formatDate(ride.date) + ' at ' + formatTime(ride.time) + '</div>' +
        '</div>' +
      '</div>' +
      '<p class="message ' + tip.type + '">' + tip.text + '</p>' +
      '<p class="muted" style="margin-top:.5rem">Live forecast from Open-Meteo</p>';
  } catch (error) {
    box.innerHTML = '<p class="empty">⚠️ Couldn\'t load the weather. ' + error.message +
                    ' Check your internet connection and refresh.</p>';
  }
}
