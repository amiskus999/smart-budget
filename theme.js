// theme.js - Shared theme logic

document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('themeToggle');
    
    // Apply saved theme on load
    applySavedTheme();
    
    if (themeToggle) {
        updateThemeToggleButton(themeToggle);
        
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark');
            const isDarkMode = document.body.classList.contains('dark');
            localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
            updateThemeToggleButton(themeToggle);
            
            // Dispatch a custom event so other scripts can update charts etc.
            window.dispatchEvent(new CustomEvent('themeChanged', { 
                detail: { isDarkMode } 
            }));
        });
    }
});

function applySavedTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark');
    }
}

function updateThemeToggleButton(button) {
    const isDarkMode = document.body.classList.contains('dark');
    button.textContent = isDarkMode ? '☀️' : '🌙';
}