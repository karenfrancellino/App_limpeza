export function loadContacts(select, storageKey, dataKey, valueKey) {
    const contacts = JSON.parse(localStorage.getItem(storageKey) ?? "[]");

    for (const contact of contacts) {
        const option = document.createElement("option");
        option.textContent = contact.name;
        option.value = contact[valueKey];
        option.dataset[dataKey] = JSON.stringify(contact);
        select.appendChild(option);
    }
}

export function saveContacts(select, storageKey, dataKey) {
    const contacts = Array.from(select.options)
        .filter(option => option.dataset[dataKey])
        .map(option => JSON.parse(option.dataset[dataKey]));

    localStorage.setItem(storageKey, JSON.stringify(contacts));
}