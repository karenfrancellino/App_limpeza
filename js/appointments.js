import { findAppointmentConflict } from "./conflicts.js";

export function initAppointments(updateHoursCounter) {
    const appointmentModal = document.getElementById("modal-rendezvous");
    const saveButton = document.getElementById("save");
    const conflictModal = document.getElementById("modal-conflit");
    const keepButton = document.getElementById("conflit-conserver");

    const travelSelect = document.getElementById("travel-minutes");
    const travelKey = "planning-nettoyage-travel-minutes";
    const savedTravel = localStorage.getItem(travelKey);
    if (Array.from(travelSelect.options).some(option => option.value === savedTravel)) {
        travelSelect.value = savedTravel;
    }
    travelSelect.addEventListener("change", () => {
        localStorage.setItem(travelKey, travelSelect.value);
    });

    function travelReminder() {
        return Number(travelSelect.value) > 0
            ? ` Prévoyez ${travelSelect.value} min de trajet entre les rendez-vous.`
            : "";
    }

    keepButton.addEventListener("click", () => {
        pendingAppointment = null;
        conflictingCard = null;
        conflictModal.classList.add("hidden");
        appointmentModal.classList.add("hidden");
        clearAppointmentForm();
    });

    let activeDay = null;
    let pendingAppointment = null;
    let conflictingCard = null;
    let editingCard = null;
    let newCardDuringEdit = null;

    const title = appointmentModal.querySelector("h2");
    const defaultTitle = title.textContent;
    const defaultSaveLabel = saveButton.textContent;

    function editAppointment(card) {
        const data = JSON.parse(card.dataset.appointment);
        activeDay = card.closest(".jour");
        editingCard = card;
        title.textContent = "Modifier le rendez-vous";
        saveButton.textContent = "Enregistrer les modifications";
        document.getElementById("client").value = data.client;
        document.getElementById("heure").value = data.startTime;
        document.getElementById("duree").value = data.duration;
        const employees = document.getElementById("employe");
        employees.selectedIndex = Array.from(employees.options).findIndex(
            option => option.text === data.employee && option.value === data.color
        );
        document.getElementById("obs").value = data.notes ?? "";
        appointmentModal.classList.remove("hidden");
    }

    // Handle the pencil before the card and day click handlers.
    document.getElementById("calendrier").addEventListener("click", event => {
        const button = event.target.closest(".edit-evento");
        if (!button) return;
        event.stopPropagation();
        editAppointment(button.closest(".evento"));
    }, true);

    // Open appointment modal
    function openAppointmentModal(day) {
        title.textContent = defaultTitle;
        saveButton.textContent = defaultSaveLabel;
        activeDay = day;

        clearAppointmentForm();

        appointmentModal.classList.remove("hidden");
    }

    // Save appointment
    saveButton.addEventListener("click", () => {
        const client = document.getElementById("client").value;
        const startTime = document.getElementById("heure").value;
        const duration = document.getElementById("duree").value;
        const notes = document.getElementById("obs").value;

        const employeeSelect = document.getElementById("employe");
        if (!client || employeeSelect.selectedIndex < 0) {
            alert("Veuillez sélectionner un client et une employée.");
            return;
        }
        const employee =
            employeeSelect.options[employeeSelect.selectedIndex].text;
        const color = employeeSelect.value;

        if (!startTime) {
            alert("Veuillez sélectionner une heure de début.");
            return;
        }

        if (!duration || Number(duration) <= 0) {
            alert("Veuillez saisir une durée valide.");
            return;
        }

        const endTime = calculateEndTime(startTime, duration);

        const date = activeDay.dataset.date;

        const appointment = {
            client,
            date,
            startTime,
            endTime,
            duration,
            employee,
            color,
            notes
        };

        const conflict = findAppointmentConflict(
            activeDay,
            appointment,
            editingCard,
            Number(travelSelect.value)
        );

        if (editingCard) {
            if (conflict) {
                alert("Choisissez un autre horaire ou une autre employée." + travelReminder());
                return;
            }

            editingCard.remove();
            editingCard = null;
            newCardDuringEdit = null;

            createAppointmentCard(
                activeDay,
                appointment,
                updateHoursCounter
            );

            saveAppointments();

            clearAppointmentForm();
            appointmentModal.classList.add("hidden");
            return;
        }

        if (conflict) {
            const conflictInfo = document.getElementById("conflit-info");
            const oldAppointment = JSON.parse(conflict.dataset.appointment);

            pendingAppointment = appointment;
            conflictingCard = conflict;

            conflictInfo.textContent =
                `${oldAppointment.employee} a déjà un rendez-vous avec ` +
                `${oldAppointment.client} de ${oldAppointment.startTime} ` +
                `à ${oldAppointment.endTime}.` + travelReminder();

            conflictModal.classList.remove("hidden");
            return;
        }

        createAppointmentCard(
            activeDay,
            appointment,
            updateHoursCounter
        );

        saveAppointments();

        clearAppointmentForm();
        appointmentModal.classList.add("hidden");
    });

    function canResolveConflict() {
        if (!pendingAppointment || !conflictingCard) return false;

        const anotherConflict = findAppointmentConflict(
            activeDay,
            pendingAppointment,
            conflictingCard,
            Number(travelSelect.value)
        );

        if (anotherConflict) {
            alert(
                "Ce rendez-vous entre en conflit avec plusieurs rendez-vous. " +
                "Modifiez d'abord les anciens rendez-vous."
            );
            return false;
        }

        return true;
    }

    document.getElementById("conflit-remplacer")
        .addEventListener("click", () => {
            if (!canResolveConflict()) return;

            conflictingCard.remove();

            createAppointmentCard(
                activeDay,
                pendingAppointment,
                updateHoursCounter
            );

            conflictModal.classList.add("hidden");
            appointmentModal.classList.add("hidden");
            clearAppointmentForm();

            saveAppointments();
            pendingAppointment = null;
            conflictingCard = null;
        });

    document.getElementById("conflit-gerer")
        .addEventListener("click", () => {
            if (!canResolveConflict()) return;

            const oldCard = conflictingCard;


            newCardDuringEdit = createAppointmentCard(
                activeDay,
                pendingAppointment,
                updateHoursCounter
            );

            pendingAppointment = null;
            conflictingCard = null;

            conflictModal.classList.add("hidden");
            editAppointment(oldCard);
        });

    appointmentModal.querySelector(".close-modal")
        .addEventListener("click", () => {
            if (!editingCard) return;

            if (newCardDuringEdit) {
                newCardDuringEdit.remove();
                updateHoursCounter();
            }

            newCardDuringEdit = null;
            editingCard = null;
            clearAppointmentForm();
        });

    loadAppointments(updateHoursCounter);

    return openAppointmentModal;
}

   
// ----------------------------
// Helpers
// ----------------------------
function saveAppointments() {
    const storageKey = "planning-nettoyage-appointments";
    const savedAppointments = JSON.parse(
        localStorage.getItem(storageKey) ?? "[]"
    );

    const visibleDates = new Set();

    for (const day of document.querySelectorAll("#calendrier .jour")) {
        visibleDates.add(day.dataset.date);
        visibleDates.add(day.querySelector(".date").textContent);
    }

    const hiddenAppointments = savedAppointments.filter(
        appointment => !visibleDates.has(appointment.date)
    );

    const visibleAppointments = Array.from(
        document.querySelectorAll("#calendrier .evento"),
        card => JSON.parse(card.dataset.appointment)
    );

    localStorage.setItem(
        storageKey,
        JSON.stringify([
            ...hiddenAppointments,
            ...visibleAppointments
        ])
    );
}

function clearAppointmentForm() {
    document.getElementById("heure").value = "";
    document.getElementById("duree").value = "";
    document.getElementById("obs").value = "";

    document.getElementById("client").selectedIndex = 0;
    document.getElementById("employe").selectedIndex = 0;
}

function calculateEndTime(startTime, duration) {
    const [hour, minute] = startTime.split(":").map(Number);

    const endDate = new Date(2026, 0, 1, hour, minute);
    endDate.setHours(endDate.getHours() + Number(duration));

    return (
        String(endDate.getHours()).padStart(2, "0") +
        ":" +
        String(endDate.getMinutes()).padStart(2, "0")
    );
}

function createAppointmentCard(day, appointment, updateHoursCounter) {
    const eventCard = document.createElement("div");
    eventCard.className = "evento";

    eventCard.style.borderLeftColor = appointment.color;

    eventCard.innerHTML = `
        <div class="evento-resumo">
            <div class="evento-topo">
                <strong></strong>
                <button class="edit-evento" type="button" title="Modifier" aria-label="Modifier le rendez-vous">✏️</button>
                <button class="delete-evento" type="button">🗑️</button>
            </div>

            <div class="hora">
                ${appointment.employee} •
                ${appointment.startTime} •
                ${appointment.duration}h
            </div>
        </div>
    `;

    eventCard.querySelector("strong").textContent = appointment.client;
    eventCard.dataset.appointment = JSON.stringify(appointment);

    eventCard.querySelector(".delete-evento")
        .addEventListener("click", (event) => {
            event.stopPropagation();

            if (confirm("Supprimer ce rendez-vous ?")) {
                eventCard.remove();
                saveAppointments();
                updateHoursCounter();
            }
        });

    eventCard.addEventListener("click", (event) => {
        event.stopPropagation();
        openGoogleCalendar(appointment);
    });

    day.appendChild(eventCard);

    updateHoursCounter();

    return eventCard;

}

function openGoogleCalendar(appointment) {
    const [year, month, day] = appointment.date.split("-").map(Number);
    const [hour, minute] = appointment.startTime.split(":").map(Number);

    const startDate = new Date(year, month - 1, day, hour, minute);
    const endDate = new Date(startDate);
    endDate.setHours(
        endDate.getHours() + Number(appointment.duration)
    );

    const formatDate = (date) =>
        date.toISOString()
            .replace(/[-:]/g, "")
            .split(".")[0] + "Z";

    const title = encodeURIComponent(
        `Nettoyage - ${appointment.client}`
    );

    const details = encodeURIComponent(
        `Employée: ${appointment.employee}
Observations: ${appointment.notes || "Aucune"}`
    );

    const url =
        `https://calendar.google.com/calendar/render?action=TEMPLATE` +
        `&text=${title}` +
        `&dates=${formatDate(startDate)}/${formatDate(endDate)}` +
        `&details=${details}`;

    window.open(url, "_blank");
}

export function loadAppointments(updateHoursCounter) {
    const savedAppointments = JSON.parse(
        localStorage.getItem("planning-nettoyage-appointments") ?? "[]"
    );

    document.querySelectorAll("#calendrier .evento").forEach(card => {
        card.remove();
    });

    for (const day of document.querySelectorAll("#calendrier .jour")) {
        const date = day.dataset.date;

        for (const appointment of savedAppointments) {
            let appointmentDate = appointment.date;

            // Convert the original three demo dates.
            if (/^[345] mai$/.test(appointmentDate)) {
                appointmentDate = `2026-05-0${parseInt(appointmentDate)}`;
            }

            if (appointmentDate === date) {
                createAppointmentCard(
                    day,
                    { ...appointment, date },
                    updateHoursCounter
                );
            }
        }
    }

    updateHoursCounter();
}