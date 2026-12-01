const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const avatar = document.getElementById("avatar");
const dayChips = document.querySelectorAll("#dayChips .chip");
const daysSummary = document.getElementById("daysSummary");
const message = document.getElementById("profileMessage");

nameInput.addEventListener("input", function () {
  avatar.textContent = initials(nameInput.value);
});

function updateDaysSummary() {
  const selected = getSelectedDays();
  daysSummary.textContent = selected.length === 0
    ? "No days selected"
    : selected.length + " day(s): " + selected.join(", ");
}

function getSelectedDays() {
  return Array.from(dayChips)
    .filter(chip => chip.classList.contains("selected"))
    .map(chip => chip.dataset.day);
}

dayChips.forEach(function (chip) {
  chip.addEventListener("click", function () {
    chip.classList.toggle("selected");
    updateDaysSummary();
  });
});

const saved = load("rt_profile", null);
if (saved) {
  nameInput.value = saved.name;
  emailInput.value = saved.email;
  phoneInput.value = saved.phone;
  document.getElementById("commuteFrom").value = saved.commuteFrom;
  document.getElementById("commuteTo").value = saved.commuteTo;
  document.getElementById("commuteTime").value = saved.commuteTime;
  dayChips.forEach(function (chip) {
    if (saved.days.includes(chip.dataset.day)) chip.classList.add("selected");
  });
  avatar.textContent = initials(saved.name);
  updateDaysSummary();
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = "message " + type;
}

document.getElementById("profileForm").addEventListener("submit", function (event) {
  event.preventDefault();
  const errors = [];

  [nameInput, emailInput, phoneInput].forEach(input => input.classList.remove("invalid"));

  if (nameInput.value.trim().length < 3) {
    errors.push("Enter your full name.");
    nameInput.classList.add("invalid");
  }
  if (!/^\S+@\S+\.\S+$/.test(emailInput.value)) {
    errors.push("Enter a valid email.");
    emailInput.classList.add("invalid");
  }
  if (!/^01[0125][0-9]{8}$/.test(phoneInput.value)) {
    errors.push("Phone must be an Egyptian mobile number (11 digits, starts with 010/011/012/015).");
    phoneInput.classList.add("invalid");
  }

  if (errors.length > 0) {
    showMessage(errors.join(" "), "error");
    return;
  }

  save("rt_profile", {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value,
    commuteFrom: document.getElementById("commuteFrom").value.trim(),
    commuteTo: document.getElementById("commuteTo").value.trim(),
    commuteTime: document.getElementById("commuteTime").value,
    days: getSelectedDays()
  });
  showMessage("✓ Profile saved. Go back to Home to see your greeting.", "success");
});
