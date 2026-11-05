import { loadAppointments } from "./appointments.js";

export function initCalendar(openAppointmentModal, updateHoursCounter) {
    const days = [...document.querySelectorAll("#calendrier .jour")];
    const dateInput = document.getElementById("calendar-start-date");

    const savedStartDate = localStorage.getItem("planning-nettoyage-view-date");
let startDate = new Date(
    `${savedStartDate ?? days[0].dataset.date}T12:00:00`
);

    const dateFormat = new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    function formatInputDate(date) {
        const year = String(date.getFullYear()).padStart(4, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function renderDays() {
        dateInput.value = formatInputDate(startDate);

        localStorage.setItem(
    "planning-nettoyage-view-date",
    dateInput.value
);

        days.forEach((day, index) => {
            const date = new Date(startDate);
            date.setDate(date.getDate() + index);

            day.dataset.date = formatInputDate(date);
            day.querySelector(".date").textContent = dateFormat.format(date);
        });

        loadAppointments(updateHoursCounter);
    }

    days.forEach(day => {
        day.addEventListener("click", () => {
            openAppointmentModal(day);
        });
    });

    document.getElementById("previous-days").addEventListener("click", () => {
        startDate.setDate(startDate.getDate() - days.length);
        renderDays();
    });

    document.getElementById("next-days").addEventListener("click", () => {
        startDate.setDate(startDate.getDate() + days.length);
        renderDays();
    });

    document.getElementById("today-button").addEventListener("click", () => {
        startDate = new Date();
        startDate.setHours(12, 0, 0, 0);
        renderDays();
    });

    dateInput.addEventListener("change", () => {
        if (!dateInput.value || !dateInput.validity.valid) return;

        startDate = new Date(`${dateInput.value}T12:00:00`);
        renderDays();
    });

    renderDays();
}