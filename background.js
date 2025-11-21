// background.js

// Výchozí taby (fallback)
const defaultTabsConfig = [
    { url: "https://gemini.google.com/", pinned: true, specialRule: "", finalTab: false },
    { url: "https://clockify.me/", pinned: false, specialRule: "clockify_login.js", finalTab: false },
    { url: "https://ticktick.com/webapp/", pinned: true, specialRule: "", finalTab: true }
];

let currentTabsConfig = [];
let clockifyTracking = {}; // { windowId: { starterTabId, handled } }

// Načtení konfigurace ze storage
function loadTabsConfig() {
    return browser.storage.local.get('customTabs').then(result => {
        currentTabsConfig = result.customTabs || defaultTabsConfig;
        console.log("Načtena konfigurace tabů:", currentTabsConfig);
        return currentTabsConfig;
    });
}

// Rozdělení tabů na initial a final
function getTabGroups(config) {
    const initialTabs = config.filter(t => !t.finalTab);
    const finalTabs = config.filter(t => t.finalTab);
    return { initialTabs, finalTabs };
}

// Otevření tabů
function openTabs(windowId) {
    const { initialTabs, finalTabs } = getTabGroups(currentTabsConfig);
    
    // Inicializace trackingu
    if (!clockifyTracking[windowId]) {
        clockifyTracking[windowId] = { starterTabId: null, handled: false };
    }
    
    let tabIndex = 0;
    
    // Otevíráme initial taby
    initialTabs.forEach(tabInfo => {
        if (tabInfo.url && tabInfo.url.length > 0) {
            browser.tabs.create({
                url: tabInfo.url,
                pinned: tabInfo.pinned,
                windowId: windowId,
                index: tabIndex
            }).then(tab => {
                // Sledujeme tab s Clockify special rule
                if (tabInfo.specialRule && tabInfo.specialRule.includes('clockify')) {
                    clockifyTracking[windowId].starterTabId = tab.id;
                    console.log(`Clockify starter tab vytvořen: ${tab.id}`);
                }
            }).catch(err => {
                console.error("Chyba při vytváření tabu:", err);
            });
            tabIndex++;
        }
    });
}

// Otevření final tabů (po Clockify loginu)
function openFinalTabs(windowId) {
    const { finalTabs } = getTabGroups(currentTabsConfig);
    const { initialTabs } = getTabGroups(currentTabsConfig);
    
    // Final taby začínají na indexu za initial taby
    let tabIndex = initialTabs.length;
    
    console.log("Otevírám final taby...");
    
    finalTabs.forEach(tabInfo => {
        if (tabInfo.url && tabInfo.url.length > 0) {
            browser.tabs.create({
                url: tabInfo.url,
                pinned: tabInfo.pinned,
                windowId: windowId,
                index: tabIndex
            }).then(() => {
                console.log(`✓ Final tab otevřen: ${tabInfo.url}`);
            });
            tabIndex++;
        }
    });
}

// === SPOUŠTĚCÍ LOGIKA ===

// Načtení konfigurace při startu
loadTabsConfig();

// Spuštění při startu prohlížeče
browser.runtime.onStartup.addListener(() => {
    loadTabsConfig().then(() => {
        browser.windows.getAll({ windowTypes: ['normal'] }).then(windows => {
            windows.forEach(window => {
                openTabs(window.id);
            });
        });
    });
});

// Spuštění při instalaci/enable addonu
browser.runtime.onInstalled.addListener(() => {
    loadTabsConfig();
});

// Spuštění při otevření nového okna
browser.windows.onCreated.addListener(window => {
    // Ignorujeme popup okna, panel okna, devtools atd.
    if (window.type !== 'normal') {
        console.log(`Ignoruji okno typu: ${window.type}`);
        return;
    }
    
    loadTabsConfig().then(() => {
        openTabs(window.id);
    });
});

// Reload při změně v nastavení
browser.runtime.onMessage.addListener((message) => {
    if (message.action === 'reloadTabs') {
        loadTabsConfig();
        console.log("Konfigurace tabů znovu načtena");
    }
});

// === LOGIKA PRO SLEDOVÁNÍ CLOCKIFY ===

browser.webNavigation.onCompleted.addListener((details) => {
    
    if (details.frameId === 0 && details.url.includes("app.clockify.me")) {
        
        const windowId = details.windowId;
        const tabId = details.tabId;
        
        console.log(`Clockify přihlášení detekováno: tab ${tabId}`);
        
        if (!clockifyTracking[windowId] || clockifyTracking[windowId].handled) {
            return;
        }

        clockifyTracking[windowId].handled = true;
        
        // Připneme a přesuneme přihlášený tab
        browser.tabs.update(tabId, { pinned: true }).then(() => {
            console.log(`Tab ${tabId} připnut.`);
            return browser.tabs.move(tabId, { index: 1 });
            
        }).then(() => {
            console.log(`Tab ${tabId} přesunut na pozici 1.`);
            
            // Zavřeme starý starter tab
            const starterTabId = clockifyTracking[windowId].starterTabId;
            if (starterTabId && starterTabId !== tabId) {
                return browser.tabs.remove(starterTabId).then(() => {
                    console.log(`Starý Clockify tab zavřen.`);
                    clockifyTracking[windowId].starterTabId = null;
                });
            }
        }).then(() => {
            
            // Otevřeme final taby
            openFinalTabs(windowId);
            
        }).catch(error => {
            console.error("Chyba při zpracování Clockify:", error);
        });
    }
}, { url: [{ hostContains: "clockify.me" }] });

// Čištění trackingu při zavření okna
browser.windows.onRemoved.addListener(windowId => {
    if (clockifyTracking[windowId]) {
        delete clockifyTracking[windowId];
        console.log(`Tracking pro okno ${windowId} vyčištěn.`);
    }
});

// Handler pro browser action (kliknutí na ikonu)
browser.browserAction.onClicked.addListener(() => {
    browser.runtime.openOptionsPage();
});