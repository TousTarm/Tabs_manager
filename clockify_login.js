// clockify_login.js

console.log("Clockify skript spuštěn - čekám na login tlačítko...");

// Funkce pro nalezení a kliknutí na login tlačítko
function attemptLogin() {
    const loginLink = document.querySelector('a.btn-login[href*="/login"]');
    
    if (loginLink) {
        loginLink.removeAttribute('target');
        loginLink.click();
        console.log("✓ Login tlačítko kliknuto!");
        return true;
    }
    return false;
}

// Pokusíme se najít tlačítko každých 100ms (rychlé kontroly)
const checkInterval = setInterval(() => {
    if (attemptLogin()) {
        clearInterval(checkInterval); // Jakmile klikneme, přestaneme kontrolovat
    }
}, 100);

// Timeout po 5 sekundách (pokud se tlačítko nenajde)
setTimeout(() => {
    clearInterval(checkInterval);
    console.log("✗ Login tlačítko nebylo nalezeno do 5 sekund.");
}, 5000);