const roomButtons = document.querySelectorAll(".room-card");
const selectedRoomText = document.getElementById("selectedRoom");
const guestSummaryText = document.getElementById("guestSummary");
const roomNote = document.getElementById("roomNote");
const reservationStatus = document.getElementById("reservationStatus");
const totalPriceText = document.getElementById("totalPrice");
const reservationForm = document.getElementById("reservationForm");
const validationMessages = document.getElementById("validationMessages");

const guestNameInput = document.getElementById("guestName");
const emailInput = document.getElementById("email");
const whatsappInput = document.getElementById("whatsapp");
const arrivalTimeInput = document.getElementById("arrivalTime");
const nightsInput = document.getElementById("nights");
const adultsInput = document.getElementById("adults");
const childFreeInput = document.getElementById("childFree");
const childPaidInput = document.getElementById("childPaid");
const cardNameInput = document.getElementById("cardName");
const cardNumberInput = document.getElementById("cardNumber");
const expiryDateInput = document.getElementById("expiryDate");
const cvvInput = document.getElementById("cvv");
const carRentalInput = document.getElementById("carRental");
const motorRentalInput = document.getElementById("motorRental");
const mealPlanInputs = document.querySelectorAll('input[name="mealPlan"]');
const galleryPhotos = document.querySelectorAll(".previewable-photo");
const photoLightbox = document.getElementById("photoLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");
const closeLightbox = document.getElementById("closeLightbox");

let selectedRoom = null;
let currentTotal = 0;

function getPositiveNumber(input, fallback = 0) {
  const value = Number(input.value);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function getReservationValues() {
  const nights = Math.max(1, getPositiveNumber(nightsInput, 1));
  const adults = Math.max(1, getPositiveNumber(adultsInput, 1));
  const childFree = getPositiveNumber(childFreeInput, 0);
  const childPaid = getPositiveNumber(childPaidInput, 0);
  const payingGuests = adults + childPaid;
  const totalGuests = adults + childPaid + childFree;
  const selectedMealPlan = document.querySelector('input[name="mealPlan"]:checked');
  const mealPlan = selectedMealPlan.value;
  const mealExtra = Number(selectedMealPlan.dataset.extra);

  return { nights, adults, childFree, childPaid, payingGuests, totalGuests, mealPlan, mealExtra };
}

function calculateTotal() {
  const values = getReservationValues();
  const roomPrice = selectedRoom ? selectedRoom.price : 0;
  const roomTotal = (roomPrice + values.mealExtra) * values.payingGuests * values.nights;
  const carRentalTotal = carRentalInput.checked ? 12 * values.nights : 0;

  currentTotal = roomTotal + carRentalTotal;
  totalPriceText.textContent = `$${currentTotal}`;

  guestSummaryText.textContent =
    `${values.payingGuests} paying guest(s), ${values.childFree} free child(ren), ${values.nights} night(s).`;

  if (!selectedRoom) {
    roomNote.textContent = "Please select a room.";
    return;
  }

  const mealNote = values.mealPlan === "All Inclusive"
    ? "All Inclusive includes three open buffet meals."
    : "Breakfast Included guests can use tea time for free.";
  const motorNote = motorRentalInput.checked
    ? " Motorbike rental request will be confirmed by reception."
    : "";
  roomNote.textContent = `${mealNote}${motorNote}`;
}

function normalizeSpaces(value) {
  return value.trim().replace(/\s+/g, " ");
}

function getDigits(value) {
  return value.replace(/\D/g, "");
}

function isValidName(value) {
  const normalized = normalizeSpaces(value);
  return normalized.length >= 3 && /\p{L}/u.test(normalized) && /^[\p{L}\s'-]+$/u.test(normalized);
}

function isWholeNumberInput(input, minimum) {
  const value = input.value.trim();
  return /^\d+$/.test(value) && Number(value) >= minimum;
}

function luhnCheck(digits) {
  let sum = 0;
  let shouldDouble = false;

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

function isValidCardNumber(value) {
  const digits = getDigits(value);

  if (digits.length < 13 || digits.length > 19 || /^(\d)\1+$/.test(digits)) {
    return false;
  }

  return luhnCheck(digits);
}

function isValidExpiryDate(value) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim());

  if (!match) {
    return false;
  }

  const expiryMonth = Number(match[1]);
  const expiryYear = 2000 + Number(match[2]);
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;

  return expiryYear > currentYear || (expiryYear === currentYear && expiryMonth >= currentMonth);
}

function clearValidationState() {
  reservationForm.querySelectorAll(".is-invalid").forEach((input) => {
    input.classList.remove("is-invalid");
  });
  validationMessages.replaceChildren();
  validationMessages.classList.remove("is-visible");
}

function showValidationErrors(errors) {
  const title = document.createElement("strong");
  const list = document.createElement("ul");

  title.textContent = "Please fix these details:";
  errors.forEach((error) => {
    const item = document.createElement("li");
    item.textContent = error.message;
    list.appendChild(item);

    if (error.field) {
      error.field.classList.add("is-invalid");
    }
  });

  validationMessages.append(title, list);
  validationMessages.classList.add("is-visible");
  reservationStatus.textContent = "Reservation could not be completed because some details are incorrect.";

  const firstInvalidField = errors.find((error) => error.field)?.field;
  if (firstInvalidField) {
    firstInvalidField.focus();
  }
}

function validateReservationForm() {
  const errors = [];
  const whatsappDigits = getDigits(whatsappInput.value);

  if (!selectedRoom) {
    errors.push({ field: null, message: "Please select a room." });
  }

  if (!isValidName(guestNameInput.value)) {
    errors.push({ field: guestNameInput, message: "Full name must contain letters only and be at least 3 characters." });
  }

  if (!emailInput.value.trim() || !emailInput.checkValidity()) {
    errors.push({ field: emailInput, message: "Please enter a valid e-mail address." });
  }

  if (whatsappDigits.length < 10 || whatsappDigits.length > 15) {
    errors.push({ field: whatsappInput, message: "WhatsApp number must contain 10 to 15 digits." });
  }

  if (!arrivalTimeInput.value) {
    errors.push({ field: arrivalTimeInput, message: "Please choose an arrival time." });
  }

  if (!isWholeNumberInput(nightsInput, 1)) {
    errors.push({ field: nightsInput, message: "Nights must be a whole number greater than 0." });
  }

  if (!isWholeNumberInput(adultsInput, 1)) {
    errors.push({ field: adultsInput, message: "Adults must be a whole number greater than 0." });
  }

  if (!isWholeNumberInput(childFreeInput, 0)) {
    errors.push({ field: childFreeInput, message: "Children 0-6 must be a whole number." });
  }

  if (!isWholeNumberInput(childPaidInput, 0)) {
    errors.push({ field: childPaidInput, message: "Children 7+ must be a whole number." });
  }

  if (!isValidName(cardNameInput.value)) {
    errors.push({ field: cardNameInput, message: "Name on card must contain letters only and be at least 3 characters." });
  }

  if (!isValidCardNumber(cardNumberInput.value)) {
    errors.push({ field: cardNumberInput, message: "Card number is not valid." });
  }

  if (!isValidExpiryDate(expiryDateInput.value)) {
    errors.push({ field: expiryDateInput, message: "Expiry date must be a valid future date in MM/YY format." });
  }

  if (!/^\d{3,4}$/.test(cvvInput.value)) {
    errors.push({ field: cvvInput, message: "CVV must contain 3 or 4 digits." });
  }

  return errors;
}

roomButtons.forEach((button) => {
  button.addEventListener("click", () => {
    roomButtons.forEach((item) => item.classList.remove("is-selected"));
    button.classList.add("is-selected");

    selectedRoom = {
      name: button.dataset.room,
      price: Number(button.dataset.price)
    };

    selectedRoomText.textContent = `${selectedRoom.name} selected.`;
    reservationStatus.textContent = "";
    calculateTotal();
  });
});

[nightsInput, adultsInput, childFreeInput, childPaidInput, carRentalInput, motorRentalInput].forEach((input) => {
  input.addEventListener("input", calculateTotal);
  input.addEventListener("change", calculateTotal);
});

mealPlanInputs.forEach((input) => {
  input.addEventListener("change", calculateTotal);
});

[guestNameInput, cardNameInput].forEach((input) => {
  input.addEventListener("input", () => {
    input.value = input.value.replace(/[0-9]/g, "");
  });
});

cardNumberInput.addEventListener("input", () => {
  const digits = getDigits(cardNumberInput.value).slice(0, 19);
  cardNumberInput.value = digits.replace(/(.{4})/g, "$1 ").trim();
});

expiryDateInput.addEventListener("input", () => {
  const digits = getDigits(expiryDateInput.value).slice(0, 4);
  expiryDateInput.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

cvvInput.addEventListener("input", () => {
  cvvInput.value = getDigits(cvvInput.value).slice(0, 4);
});

reservationForm.querySelectorAll("input").forEach((input) => {
  input.addEventListener("input", () => {
    input.classList.remove("is-invalid");
  });
  input.addEventListener("change", () => {
    input.classList.remove("is-invalid");
  });
});

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearValidationState();
  calculateTotal();

  const errors = validateReservationForm();

  if (errors.length > 0) {
    showValidationErrors(errors);
    return;
  }

  const guestName = normalizeSpaces(guestNameInput.value);
  const arrivalTime = arrivalTimeInput.value;
  const cardLastFour = getDigits(cardNumberInput.value).slice(-4);

  reservationStatus.textContent =
    `Reservation received for ${guestName}. Meal plan: ${getReservationValues().mealPlan}. Arrival time: ${arrivalTime}. Card ending ${cardLastFour} was validated. Payment total: $${currentTotal}.`;
});

function openPhotoPreview(photo) {
  const caption = photo.closest("figure").querySelector("figcaption").textContent;

  lightboxImage.src = photo.src;
  lightboxImage.alt = photo.alt;
  lightboxCaption.textContent = caption;
  photoLightbox.classList.add("is-open");
  photoLightbox.setAttribute("aria-hidden", "false");
}

function closePhotoPreview() {
  photoLightbox.classList.remove("is-open");
  photoLightbox.setAttribute("aria-hidden", "true");
}

galleryPhotos.forEach((photo) => {
  photo.addEventListener("click", () => openPhotoPreview(photo));
  photo.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPhotoPreview(photo);
    }
  });
});

closeLightbox.addEventListener("click", closePhotoPreview);
photoLightbox.addEventListener("click", (event) => {
  if (event.target === photoLightbox) {
    closePhotoPreview();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePhotoPreview();
  }
});

calculateTotal();
