const searchInput = document.getElementById("search");
const openOnly = document.getElementById("openOnly");
let dayFilter = "all";

document.querySelectorAll("#dayFilter .chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    document.querySelectorAll("#dayFilter .chip").forEach(c => c.classList.remove("selected"));
    chip.classList.add("selected");
    dayFilter = chip.dataset.filter;
    showGroups();
  });
});

function matchesDays(group) {
  const weekend = group.days.some(day => day === "Fri" || day === "Sat");
  if (dayFilter === "weekdays") return !weekend;
  if (dayFilter === "weekend") return weekend;
  return true;
}

function joinGroup(id) {
  const group = getAllGroups().find(g => g.id === id);
  if (isGroupFull(group)) {
    alertMessage("“" + group.name + "” is full. Choose another group.");
    return;
  }
  const ids = getMyGroupIds();
  ids.push(id);
  save("rt_myGroups", ids);
  showGroups();
}

function leaveGroup(id) {
  save("rt_myGroups", getMyGroupIds().filter(groupId => groupId !== id));
  showGroups();
}

function alertMessage(text) {
  const box = document.getElementById("groupMessage");
  box.textContent = text;
  box.classList.remove("hidden");
}

function groupCard(group, joined) {
  const full = isGroupFull(group);
  let button;
  if (joined) {
    button = '<button class="btn btn-danger btn-small" data-leave="' + group.id + '">Leave group</button>';
  } else if (full) {
    button = '<button class="btn btn-small" disabled>Full</button>';
  } else {
    button = '<button class="btn btn-small" data-join="' + group.id + '">Request to join</button>';
  }

  return '<div class="card hoverable">' +
      '<div class="row between"><h3>' + escapeHTML(group.name) + '</h3>' +
      '<span class="badge ' + (full ? 'declined' : 'accepted') + '">' + (full ? 'Full' : 'Open') + '</span></div>' +
      '<div class="route">' + escapeHTML(group.from) + '<span class="arrow">→</span>' + escapeHTML(group.to) + '</div>' +
      '<div class="meta"><span>📅 ' + group.days.join(", ") + '</span><span>🕗 ' + formatTime(group.time) + '</span>' +
      '<span>👥 ' + getMemberCount(group) + ' / ' + group.maxMembers + ' members</span></div>' +

      '<details style="margin-bottom:.8rem"><summary class="muted" style="cursor:pointer">View group</summary>' +
      '<p style="margin-top:.4rem">' + escapeHTML(group.description || "No description.") + '</p></details>' +
      button +
    '</div>';
}

function showGroups() {
  const text = normalizePlace(searchInput.value).toLowerCase();
  const myIds = getMyGroupIds();
  document.getElementById("groupMessage").classList.add("hidden");

  const groups = getAllGroups().filter(function (group) {
    const words = (group.name + " " + group.from + " " + group.to).toLowerCase();
    return words.includes(text)
        && matchesDays(group)
        && (!openOnly.checked || !isGroupFull(group))
        && !myIds.includes(group.id);
  });

  document.getElementById("groupCount").textContent = groups.length;
  const list = document.getElementById("groupList");
  list.innerHTML = groups.length === 0
    ? '<p class="empty">No groups match. <a href="create-group.html">Create your own group</a>.</p>'
    : groups.map(group => groupCard(group, false)).join("");

  const mine = getAllGroups().filter(group => myIds.includes(group.id));
  document.getElementById("myGroupList").innerHTML = mine.length === 0
    ? '<p class="empty">You are not in any group yet.</p>'
    : mine.map(group => groupCard(group, true)).join("");

  document.querySelectorAll("[data-join]").forEach(b =>
    b.addEventListener("click", () => joinGroup(Number(b.dataset.join))));
  document.querySelectorAll("[data-leave]").forEach(b =>
    b.addEventListener("click", () => leaveGroup(Number(b.dataset.leave))));
}

searchInput.addEventListener("input", showGroups);
openOnly.addEventListener("change", showGroups);
showGroups();
