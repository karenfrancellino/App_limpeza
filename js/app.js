import { initAppointments } from "./appointments.js";
import { initModals } from "./modals.js";
import { initClients } from "./clients.js";
import { initEmployees } from "./employees.js";
import { initCalendar } from "./calendar.js";

function updateHoursCounter() {
    const counter = document.getElementById("compteur-heures");
    const hoursByEmployee = new Map();

    for (const card of document.querySelectorAll("#calendrier .evento")) {
        const { employee, duration } = JSON.parse(card.dataset.appointment);
        const total = hoursByEmployee.get(employee) ?? 0;

        hoursByEmployee.set(employee, total + Number(duration));
    }

    const hoursFormat = new Intl.NumberFormat("fr-FR");
    counter.replaceChildren();

    for (const [employee, hours] of hoursByEmployee) {
        const row = document.createElement("p");
        row.textContent = `${employee} : ${hoursFormat.format(hours)} h`;
        counter.appendChild(row);
    }
}

initModals();nao 
initClients();
initEmployees();

const openAppointmentModal = initAppointments(updateHoursCounter);
initCalendar(openAppointmentModal, updateHoursCounter);
