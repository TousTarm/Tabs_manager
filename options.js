// options.js

// Výchozí taby (fallback pokud není nic v storage)
const defaultTabs = [
    { url: "https://gemini.google.com/", pinned: true, specialRule: "", finalTab: false },
    { url: "https://clockify.me/", pinned: false, specialRule: "clockify_login.js", finalTab: false },
    { url: "https://ticktick.com/webapp/", pinned: true, specialRule: "", finalTab: true }
];

let tabs = [];
let draggedElement = null;

// Načtení tabů ze storage
function loadTabs() {
    browser.storage.local.get('customTabs').then(result => {
        tabs = result.customTabs || defaultTabs;
        renderTabs();
    });
}

// Vykreslení tabů do tabulky
function renderTabs() {
    const tabList = document.getElementById('tabList');
    tabList.innerHTML = '';

    tabs.forEach((tab, index) => {
        const row = document.createElement('div');
        row.className = 'tab-row';
        row.draggable = true;
        row.dataset.index = index;

        // Drag handle
        const dragHandle = document.createElement('div');
        dragHandle.className = 'drag-handle';
        dragHandle.textContent = '⋮⋮';
        row.appendChild(dragHandle);

        // URL input
        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.className = 'tab-url';
        urlInput.value = tab.url || '';
        urlInput.placeholder = 'https://example.com';
        row.appendChild(urlInput);

        // Pinned checkbox container
        const pinnedContainer = document.createElement('div');
        pinnedContainer.className = 'checkbox-container';
        const pinnedCheckbox = document.createElement('input');
        pinnedCheckbox.type = 'checkbox';
        pinnedCheckbox.className = 'tab-pinned';
        pinnedCheckbox.checked = tab.pinned || false;
        pinnedContainer.appendChild(pinnedCheckbox);
        row.appendChild(pinnedContainer);

        // Special rule input
        const specialInput = document.createElement('input');
        specialInput.type = 'text';
        specialInput.className = 'tab-special';
        specialInput.value = tab.specialRule || '';
        specialInput.placeholder = 'script.js';
        row.appendChild(specialInput);

        // Final tab checkbox container
        const finalContainer = document.createElement('div');
        finalContainer.className = 'checkbox-container';
        const finalCheckbox = document.createElement('input');
        finalCheckbox.type = 'checkbox';
        finalCheckbox.className = 'tab-final';
        finalCheckbox.checked = tab.finalTab || false;
        finalContainer.appendChild(finalCheckbox);
        row.appendChild(finalContainer);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.textContent = '🗑️';
        deleteBtn.addEventListener('click', () => deleteTab(index));
        row.appendChild(deleteBtn);

        // Drag and drop
        row.addEventListener('dragstart', handleDragStart);
        row.addEventListener('dragover', handleDragOver);
        row.addEventListener('drop', handleDrop);
        row.addEventListener('dragend', handleDragEnd);

        tabList.appendChild(row);
    });
}

// Přidání nového tabu
function addTab() {
    tabs.push({ url: "", pinned: false, specialRule: "", finalTab: false });
    renderTabs();
    showStatus('Tab added', 'success');
}

// Smazání tabu
function deleteTab(index) {
    if (tabs.length <= 1) {
        showStatus('Cannot delete last tab', 'error');
        return;
    }
    tabs.splice(index, 1);
    renderTabs();
    showStatus('Tab deleted', 'success');
}

// Uložení do storage
function saveTabs() {
    // Načteme aktuální hodnoty z inputů
    const rows = document.querySelectorAll('.tab-row');
    tabs = [];

    rows.forEach(row => {
        const url = row.querySelector('.tab-url').value.trim();
        const pinned = row.querySelector('.tab-pinned').checked;
        const specialRule = row.querySelector('.tab-special').value.trim();
        const finalTab = row.querySelector('.tab-final').checked;

        tabs.push({ url, pinned, specialRule, finalTab });
    });

    // Uložíme do storage
    browser.storage.local.set({ customTabs: tabs }).then(() => {
        showStatus('Settings saved', 'success');
        
        // Notifikace background scriptu o změně
        browser.runtime.sendMessage({ action: 'reloadTabs' }).catch(() => {
            // Background script možná ještě neběží, není problém
        });
    }).catch(err => {
        showStatus('Error saving: ' + err.message, 'error');
    });
}

// Zobrazení stavové zprávy
function showStatus(message, type) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = 'status ' + type;

    setTimeout(() => {
        status.className = 'status';
    }, 3000);
}

// Drag and Drop funkce
function handleDragStart(e) {
    draggedElement = this;
    this.style.opacity = '0.4';
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    if (draggedElement !== this) {
        const draggedIndex = parseInt(draggedElement.dataset.index);
        const targetIndex = parseInt(this.dataset.index);

        // Přesunutí v poli
        const draggedTab = tabs[draggedIndex];
        tabs.splice(draggedIndex, 1);
        tabs.splice(targetIndex, 0, draggedTab);

        renderTabs();
        showStatus('Order changed', 'success');
    }

    return false;
}

function handleDragEnd(e) {
    this.style.opacity = '1';
}

// Event listeners
document.getElementById('addRow').addEventListener('click', addTab);
document.getElementById('saveButton').addEventListener('click', saveTabs);

// Načtení při otevření stránky
loadTabs();