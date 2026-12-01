const PLACES = {
  "maadi":          [29.9602, 31.2569],
  "new cairo":      [30.0300, 31.4700],
  "heliopolis":     [30.0910, 31.3220],
  "nasr city":      [30.0560, 31.3300],
  "zamalek":        [30.0626, 31.2197],
  "dokki":          [30.0380, 31.2120],
  "downtown":       [30.0444, 31.2357],
  "mohandessin":    [30.0560, 31.2000],
  "6th of october": [29.9285, 30.9188],
  "sheikh zayed":   [30.0440, 30.9760],
  "el shorouk":     [30.1430, 31.6300],
  "rehab":          [30.0590, 31.4930]
};

const PLACE_NICKNAMES = {
  "tagamo3": "New Cairo", "el tagamo3": "New Cairo", "tagamoa": "New Cairo", "tagamo": "New Cairo",
  "fifth settlement": "New Cairo", "5th settlement": "New Cairo", "el tagamo3 el 5ames": "New Cairo",
  "التجمع": "New Cairo", "التجمع الخامس": "New Cairo", "القاهرة الجديدة": "New Cairo",
  "المعادي": "Maadi", "el maadi": "Maadi",
  "masr el gedida": "Heliopolis", "مصر الجديدة": "Heliopolis",
  "madinet nasr": "Nasr City", "مدينة نصر": "Nasr City",
  "الزمالك": "Zamalek", "الدقي": "Dokki", "المهندسين": "Mohandessin",
  "wust el balad": "Downtown", "west el balad": "Downtown", "وسط البلد": "Downtown",
  "october": "6th of October", "6 october": "6th of October", "6th october": "6th of October", "أكتوبر": "6th of October", "اكتوبر": "6th of October",
  "zayed": "Sheikh Zayed", "الشيخ زايد": "Sheikh Zayed",
  "shorouk": "El Shorouk", "الشروق": "El Shorouk",
  "el rehab": "Rehab", "الرحاب": "Rehab"
};

function normalizePlace(name) {
  const key = name.trim().toLowerCase();
  return PLACE_NICKNAMES[key] || name.trim();
}

function daysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function todayISO() {
  return daysFromToday(0);
}

const SAMPLE_RIDES = [
  { id: 1, driver: "Mohamed Ibrahim", from: "Maadi",      to: "New Cairo",   date: daysFromToday(1), time: "08:00", seats: 2, cost: 150, rating: 4.8, car: "Hyundai Elantra · Silver" },
  { id: 2, driver: "Sarah M.",        from: "Maadi",      to: "Heliopolis",  date: daysFromToday(1), time: "09:30", seats: 3, cost: 120, rating: 4.9, car: "Kia Cerato · White" },
  { id: 3, driver: "Omar Khaled",     from: "Nasr City",  to: "New Cairo",   date: daysFromToday(2), time: "07:45", seats: 1, cost: 90,  rating: 4.6, car: "Toyota Corolla · Black" },
  { id: 4, driver: "Nour Adel",       from: "Zamalek",    to: "Sheikh Zayed",date: daysFromToday(2), time: "17:30", seats: 2, cost: 200, rating: 4.7, car: "MG 5 · Blue" },
  { id: 5, driver: "Youssef Samir",   from: "Heliopolis", to: "Downtown",    date: daysFromToday(3), time: "13:15", seats: 4, cost: 80,  rating: 4.5, car: "Chevrolet Optra · Grey" },
  { id: 6, driver: "Laila Hassan",    from: "Dokki",      to: "Rehab",       date: daysFromToday(3), time: "18:00", seats: 2, cost: 170, rating: 5.0, car: "Nissan Sunny · Red" }
];

const SAMPLE_GROUPS = [
  { id: 101, name: "Maadi → New Cairo commuters", from: "Maadi",     to: "New Cairo",  days: ["Sun","Mon","Tue","Wed","Thu"], time: "07:45", members: 12, maxMembers: 15, description: "Daily morning commute for students and employees." },
  { id: 102, name: "Heliopolis early birds",      from: "Heliopolis",to: "Downtown",   days: ["Sun","Tue","Thu"],             time: "07:00", members: 6,  maxMembers: 6,  description: "Leave early, beat the traffic." },
  { id: 103, name: "October weekend crew",        from: "6th of October", to: "Zamalek", days: ["Fri","Sat"],              time: "11:00", members: 4,  maxMembers: 8,  description: "Relaxed weekend rides into the city." },
  { id: 104, name: "Nasr City → Rehab",           from: "Nasr City", to: "Rehab",      days: ["Sun","Mon","Wed"],             time: "08:30", members: 9,  maxMembers: 10, description: "Quiet, punctual group. No smoking." }
];

function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (e) {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.log("Could not save to localStorage", e);
  }
}

function getAllRides() {

  return SAMPLE_RIDES.concat(load("rt_myRides", []));
}

function getRideById(id) {
  return getAllRides().find(ride => ride.id === Number(id));
}

function getOpenRides() {
  return getAllRides().filter(ride => ride.status !== "Cancelled");
}

function getSeatsLeft(ride) {
  const taken = load("rt_seatsTaken", {});
  return ride.seats - (taken[ride.id] || 0);
}

function takeSeats(rideId, count) {
  const taken = load("rt_seatsTaken", {});
  taken[rideId] = (taken[rideId] || 0) + count;
  save("rt_seatsTaken", taken);
}

function releaseSeats(rideId, count) {
  const taken = load("rt_seatsTaken", {});
  taken[rideId] = Math.max(0, (taken[rideId] || 0) - count);
  save("rt_seatsTaken", taken);
}

function getAllGroups() {

  return SAMPLE_GROUPS.concat(load("rt_createdGroups", []));
}

function getMyGroupIds() {
  return load("rt_myGroups", []);
}

function getMemberCount(group) {
  return group.members + (getMyGroupIds().includes(group.id) ? 1 : 0);
}

function isGroupFull(group) {
  return getMemberCount(group) >= group.maxMembers;
}

function markField(input, isOk) {
  input.classList.toggle("invalid", !isOk);
  return isOk;
}

function formatDate(isoDate) {
  if (!isoDate) return "Any day";
  const d = new Date(isoDate + "T00:00");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function formatTime(time) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + " " + suffix;
}

function initials(name) {
  return name.trim().split(/\s+/).map(word => word[0]).join("").slice(0, 2).toUpperCase() || "?";
}

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fillPlaceList() {
  const list = document.getElementById("places");
  if (!list) return;
  Object.keys(PLACES).forEach(key => {
    const option = document.createElement("option");

    option.value = key.split(" ")
      .map(word => word === "of" ? word : word[0].toUpperCase() + word.slice(1))
      .join(" ");
    list.appendChild(option);
  });
}
