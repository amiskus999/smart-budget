// JavaScript for Budgeting App

// DOM Elements
const themeToggle = document.getElementById('themeToggle');
const monthSelect = document.getElementById('monthSelect');
const incomeInput = document.getElementById('incomeInput');
const expensesContainer = document.getElementById('expensesContainer');
const addExpenseBtn = document.getElementById('addExpenseBtn');
const saveBudgetBtn = document.getElementById('saveBudgetBtn');
const budgetSummary = document.getElementById('budgetSummary');
const summaryMonth = document.getElementById('summaryMonth');
const summaryIncome = document.getElementById('summaryIncome');
const summaryExpenses = document.getElementById('summaryExpenses');
const summaryRemaining = document.getElementById('summaryRemaining');
const spendingChartCanvas = document.getElementById('spendingChart');
const printBudgetBtn = document.getElementById('printBudgetBtn'); 

const detailedExpensesList = document.getElementById('detailedExpensesList'); // New DOM element for detailed expenses


// New DOM Elements for month navigation
const prevMonthBtn = document.getElementById('prevMonthBtn');
const nextMonthBtn = document.getElementById('nextMonthBtn');

// New DOM elements for individual expense history
const expenseCategorySelect = document.getElementById('expenseCategorySelect');
const individualExpenseChartCanvas = document.getElementById('individualExpenseChart');

// Chart instances
let spendingChart;
let individualExpenseChart; 

// Data Structure: budgets will be an object where keys are month-year strings (e.g., "2023-01")
// and values are objects containing income, expenses array.
let budgets = {}; 

// Constants
const LOCAL_STORAGE_KEY = 'smartBudgetAppData';

/**
 * Initializes the application: loads data, sets up UI, and renders initial state.
 */
document.addEventListener('DOMContentLoaded', async () => {
    loadBudgets();
    populateMonthSelect();
    renderCurrentMonthBudget();
    updateChart(); 
    populateExpenseCategoriesSelect(); 
    updateIndividualExpenseChart(); 
    applySavedTheme();
    updateThemeToggleButton(); 

    // Moved event listeners inside DOMContentLoaded to ensure elements are loaded
    printBudgetBtn.addEventListener('click', () => {
        updateChart(); // Ensure charts are up-to-date before printing
        updateIndividualExpenseChart(expenseCategorySelect.value);

       // Add a small delay to allow Chart.js to render completely before printing
        setTimeout(() => {
            window.print();
        }, 400); // 300ms delay

        const restoreCharts = () => {
            updateChart(); // Re-render main chart
            updateIndividualExpenseChart(expenseCategorySelect.value); // Re-render individual chart
            window.removeEventListener('afterprint', restoreCharts); // Clean up the listener
        };
        window.addEventListener('afterprint', restoreCharts);
    });
});

/**
 * Updates the theme toggle button's text content with appropriate emoji.
 */
function updateThemeToggleButton() {
    const isDarkMode = document.body.classList.contains('dark');
    themeToggle.textContent = isDarkMode ? '☀️' : '🌙';
}

/**
 * Toggles between light and dark mode themes.
 * Saves the current theme preference to local storage.
 */
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const isDarkMode = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    updateThemeToggleButton(); 
    // Re-render both charts to pick up theme colors
    updateChart();
    updateIndividualExpenseChart(expenseCategorySelect.value);
});

/**
 * Applies the theme preference saved in local storage.
 */
function applySavedTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark');
    }
}

/**
 * Generates month options for the month selector.
 * Includes the current month, previous 11 months, and up to the year 2070.
 */
function populateMonthSelect() {
    monthSelect.innerHTML = ''; 
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // Add past 11 months (total 12 months including current)
    for (let i = 11; i >= 0; i--) { 
        const date = new Date(currentYear, currentMonth - i, 1);
        const monthName = date.toLocaleString('default', { month: 'long' });
        const year = date.getFullYear();
        const monthValue = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}`; 
        const option = document.createElement('option');
        option.value = monthValue;
        option.textContent = `${monthName} ${year}`;
        monthSelect.appendChild(option);
    }

    // Add months up to the year 2070
    const endYear = 2070;
    for (let y = currentYear; y <= endYear; y++) {
        for (let m = 0; m < 12; m++) {
            // For the current year, only add future months (after currentMonth)
            if (y === currentYear && m < currentMonth) {
                continue;
            }

            const date = new Date(y, m, 1);
            const monthName = date.toLocaleString('default', { month: 'long' });
            const year = date.getFullYear();
            const monthValue = `${year}-${String(date.getMonth() + 1).padStart(2, '0')}`; 

            // Only add if not already present (prevents duplicates for current year's remaining months)
            if (!Array.from(monthSelect.options).some(opt => opt.value === monthValue)) {
                const option = document.createElement('option');
                option.value = monthValue;
                option.textContent = `${monthName} ${year}`;
                monthSelect.appendChild(option);
            }
        }
    }

    // Set the current month as selected by default
    const currentMonthFormatted = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
    monthSelect.value = currentMonthFormatted;
}

/**
 * Event listener for when the selected month changes.
 * Renders the budget data for the newly selected month.
 */
monthSelect.addEventListener('change', renderCurrentMonthBudget);

/**
 * Navigates to the previous month in the month selector.
 */
prevMonthBtn.addEventListener('click', () => {
    const currentIndex = monthSelect.selectedIndex;
    if (currentIndex > 0) {
        monthSelect.selectedIndex = currentIndex - 1;
        renderCurrentMonthBudget();
    }
});

/**
 * Navigates to the next month in the month selector.
 */
nextMonthBtn.addEventListener('click', () => {
    const currentIndex = monthSelect.selectedIndex;
    if (currentIndex < monthSelect.options.length - 1) {
        monthSelect.selectedIndex = currentIndex + 1;
        renderCurrentMonthBudget();
    }
});

/**
 * Creates a new expense input row and appends it to the expenses container.
 * Includes input fields for name, value, type (amount/percentage), and a remove button.
 */
addExpenseBtn.addEventListener('click', () => {
    addExpenseRow({ name: '', value: '', type: 'amount' });
});

/**
 * Adds a single expense row to the expenses container.
 * @param {Object} expenseData - Initial data for the expense row (name, value, type).
 */
function addExpenseRow(expenseData = { name: '', value: '', type: 'amount' }) {
    const expenseItem = document.createElement('div');
    expenseItem.className = 'expense-item flex flex-col sm:flex-row items-stretch sm:items-center gap-2'; 

    expenseItem.innerHTML = `
        <input type="text" placeholder="Expense Name (e.g., Rent)" class="expense-name w-full sm:flex-grow rounded-md border-gray-300 shadow-sm p-2" value="${expenseData.name}">
        <div class="value-type-remove-group flex items-center gap-2 w-full sm:w-auto">
            <input type="number" placeholder="Amount" class="expense-value flex-1 rounded-md border-gray-300 shadow-sm p-2" value="${expenseData.value}">
            <select class="expense-type rounded-md border-gray-300 shadow-sm p-2">
                <option value="amount" ${expenseData.type === 'amount' ? 'selected' : ''}>$</option>
                <option value="percentage" ${expenseData.type === 'percentage' ? 'selected' : ''}>%</option>
            </select>
            <button class="remove-expense w-8 h-8 flex items-center justify-center bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors duration-200 text-xl font-bold">
                <!-- Trash Bin SVG Icon -->
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5">
                    <path d="M3 6l2 16h14l2-16H3zm13 0H8l-.75-3.5h9.5L16 6zM8 9h2v8H8V9zm4 0h2v8h-2V9zm4 0h2v8h-2V9z"/>
                </svg>
            </button>
        </div>
    `;
    expensesContainer.appendChild(expenseItem);

    // Add event listener for the new remove button
    expenseItem.querySelector('.remove-expense').addEventListener('click', () => {
        expenseItem.remove();
        // Re-calculate and update summary/chart after removal
        updateBudgetSummary();
        updateChart();
        populateExpenseCategoriesSelect(); 
        updateIndividualExpenseChart(expenseCategorySelect.value); 
    });

    // Add event listeners for input changes to update summary and chart in real-time
    expenseItem.querySelector('.expense-name').addEventListener('input', () => {
        updateBudgetSummary();
        updateChart();
        // If expense name changes, categories might need updating
        populateExpenseCategoriesSelect();
        updateIndividualExpenseChart(expenseCategorySelect.value);
    });
    expenseItem.querySelector('.expense-value').addEventListener('input', () => {
        updateBudgetSummary();
        updateChart();
        updateIndividualExpenseChart(expenseCategorySelect.value);
    });
    expenseItem.querySelector('.expense-type').addEventListener('change', () => {
        updateBudgetSummary();
        updateChart();
        updateIndividualExpenseChart(expenseCategorySelect.value);
    });
}

/**
 * Clears all existing expense input rows from the container.
 */
function clearExpenseRows() {
    expensesContainer.innerHTML = '';
}

/**
 * Renders the budget data for the currently selected month.
 * Populates income, expense inputs, and updates the summary.
 */
function renderCurrentMonthBudget() {
    const selectedMonth = monthSelect.value;
    const monthData = budgets[selectedMonth];

    clearExpenseRows(); 

    if (monthData) {
        incomeInput.value = monthData.income;
        monthData.expenses.forEach(expense => addExpenseRow(expense));
    } else {
        // If no data for this month, reset inputs and add a default expense row
        incomeInput.value = '';
        addExpenseRow(); 
    }
    updateBudgetSummary(); 
}

/**
 * Collects the budget data from the input fields.
 * @returns {Object} An object containing income and an array of expenses.
 */
function getCurrentBudgetInputs() {
    const income = parseFloat(incomeInput.value) || 0;
    const expenses = [];

    document.querySelectorAll('.expense-item').forEach(item => {
        const name = item.querySelector('.expense-name').value.trim();
        const value = parseFloat(item.querySelector('.expense-value').value) || 0;
        const type = item.querySelector('.expense-type').value;

        if (name) { 
            expenses.push({ name, value, type });
        }
    });
    return { income, expenses };
}

/**
 * Calculates the total expenses and remaining budget for the current month.
 * Updates the budget summary display.
 */
function updateBudgetSummary() {
    const { income, expenses } = getCurrentBudgetInputs();
    const selectedMonthText = monthSelect.options[monthSelect.selectedIndex].text;

    let totalExpenses = 0;
    detailedExpensesList.innerHTML = ''; // Clear previous detailed expenses

    if (expenses.length > 0) {
        expenses.forEach(expense => {
            let expenseAmount = 0;
            if (expense.type === 'amount') {
                expenseAmount = expense.value;
            } else if (expense.type === 'percentage') {
                expenseAmount = (income * (expense.value / 100));
            }
            totalExpenses += expenseAmount;

            // Add to detailed expenses list
            const expenseItem = document.createElement('p');
            expenseItem.className = 'flex justify-between items-center text-lg font-semibold text-gray-900 dark:text-gray-900';
            expenseItem.innerHTML = `<span>${expense.name}:</span> <span class="font-medium">$${expenseAmount.toFixed(2)}</span>`;
            detailedExpensesList.appendChild(expenseItem);
        });
    } else {
        detailedExpensesList.innerHTML = '<p class="text-gray-900 italic dark:text-gray-900 text-lg font-semibold">No expenses allocated for this month.</p>';
    }


    const remainingBudget = income - totalExpenses;

    summaryMonth.textContent = selectedMonthText; 
    summaryIncome.textContent = income.toFixed(2);
    summaryExpenses.textContent = totalExpenses.toFixed(2);
    summaryRemaining.textContent = remainingBudget.toFixed(2);

    // Highlight remaining budget based on its value
    summaryRemaining.classList.remove('text-green-600', 'text-red-600');
    if (remainingBudget >= 0) {
        summaryRemaining.classList.add('text-green-600');
    } else {
        summaryRemaining.classList.add('text-red-600');
    }
}

// Add input event listeners to income and all expense fields for real-time updates
incomeInput.addEventListener('input', updateBudgetSummary);
expensesContainer.addEventListener('input', (event) => {
    if (event.target.classList.contains('expense-name') ||
        event.target.classList.contains('expense-value') ||
        event.target.classList.contains('expense-type')) {
        updateBudgetSummary();
    }
});

/**
 * Saves the current month's budget data to the `budgets` object and local storage.
 */
saveBudgetBtn.addEventListener('click', () => {
    const selectedMonth = monthSelect.value;
    const { income, expenses } = getCurrentBudgetInputs();

    budgets[selectedMonth] = { income, expenses };
    saveBudgets(); 
    updateChart(); 
    populateExpenseCategoriesSelect(); 
    updateIndividualExpenseChart(expenseCategorySelect.value); 
    alertUser('Budget Saved! ✨'); 
});

/**
 * Loads budget data from local storage into the `budgets` object.
 */
function loadBudgets() {
    const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedData) {
        try {
            budgets = JSON.parse(savedData);
        } catch (e) {
            console.error("Error parsing stored budget data:", e);
            budgets = {}; 
        }
    } else {
        budgets = {};
    }
}

/**
 * Saves the current `budgets` object to local storage.
 */
function saveBudgets() {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(budgets));
}

/**
 * Updates the spending history chart using Chart.js.
 * Displays total income and total expenses for each month.
 */
function updateChart() {
    const monthLabels = [];
    const incomeData = [];
    const expensesData = [];

    // Sort months chronologically for chart display
    const sortedMonths = Object.keys(budgets).sort((a, b) => {
        return new Date(a) - new Date(b);
    });

    sortedMonths.forEach(monthKey => {
        const monthData = budgets[monthKey];
        const [year, monthNum] = monthKey.split('-');
        const monthName = new Date(year, parseInt(monthNum) - 1).toLocaleString('default', { month: 'short' });
        monthLabels.push(`${monthName} ${year}`);
        incomeData.push(monthData.income);

        let totalExpenses = 0;
        monthData.expenses.forEach(expense => {
            if (expense.type === 'amount') {
                totalExpenses += expense.value;
            } else if (expense.type === 'percentage') {
                totalExpenses += (monthData.income * (expense.value / 100));
            }
        });
        expensesData.push(totalExpenses);
    });

    const chartData = {
        labels: monthLabels,
        datasets: [
            {
                label: '💰', 
                data: incomeData,
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                tension: 0.1,
                fill: true
            },
            {
                label: '$ Spent', 
                data: expensesData,
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                tension: 0.1,
                fill: true
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false, 
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    color: document.body.classList.contains('dark') ? '#e2e8f0' : '#4a5568'
                }
            },
            title: {
                display: true,
                text: 'Monthly Income vs. Expenses',
                color: document.body.classList.contains('dark') ? '#e2e8f0' : '#4a5568'
            }
        },
        scales: {
            x: {
                ticks: {
                    color: document.body.classList.contains('dark') ? '#cbd5e0' : '#4a5568'
                },
                grid: {
                    color: document.body.classList.contains('dark') ? '#4a5568' : '#e2e8f0'
                }
            },
            y: {
                beginAtZero: true,
                ticks: {
                    color: document.body.classList.contains('dark') ? '#cbd5e0' : '#4a5568'
                },
                grid: {
                    color: document.body.classList.contains('dark') ? '#4a5568' : '#e2e8f0'
                }
            }
        }
    };

    if (spendingChart) {
        spendingChart.destroy(); 
    }

    spendingChart = new Chart(spendingChartCanvas, {
        type: 'line',
        data: chartData,
        options: chartOptions
    });
}

/**
 * Populates the expense category select dropdown with unique expense names
 * from all saved budgets.
 */
function populateExpenseCategoriesSelect() {
    const categories = new Set();
    for (const monthKey in budgets) {
        budgets[monthKey].expenses.forEach(expense => {
            if (expense.name) {
                categories.add(expense.name);
            }
        });
    }

    // Clear existing options, but keep the default "Select a category"
    expenseCategorySelect.innerHTML = '<option value="">-- Select a category --</option>';
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category;
        expenseCategorySelect.appendChild(option);
    });

    // Set the selected value back if it existed, or default to empty
    const currentSelection = expenseCategorySelect.dataset.lastSelected || '';
    if (categories.has(currentSelection)) {
        expenseCategorySelect.value = currentSelection;
    } else {
        expenseCategorySelect.value = '';
    }
}

/**
 * Updates the individual expense history chart based on the selected category.
 * @param {string} selectedCategory - The name of the expense category to chart.
 */
function updateIndividualExpenseChart(selectedCategory) {
    const monthLabels = [];
    const expenseValues = [];
    const isDarkMode = document.body.classList.contains('dark');

    // Sort months chronologically
    const sortedMonths = Object.keys(budgets).sort((a, b) => new Date(a) - new Date(b));

    sortedMonths.forEach(monthKey => {
        const monthData = budgets[monthKey];
        const [year, monthNum] = monthKey.split('-');
        const monthName = new Date(year, parseInt(monthNum) - 1).toLocaleString('default', { month: 'short' });
        monthLabels.push(`${monthName} ${year}`);

        let expenseAmount = 0;
        if (selectedCategory) {
            const foundExpense = monthData.expenses.find(exp => exp.name === selectedCategory);
            if (foundExpense) {
                if (foundExpense.type === 'amount') {
                    expenseAmount = foundExpense.value;
                } else if (foundExpense.type === 'percentage') {
                    expenseAmount = (monthData.income * (foundExpense.value / 100));
                }
            }
        }
        expenseValues.push(expenseAmount);
    });

    const chartData = {
        labels: monthLabels,
        datasets: [
            {
                label: selectedCategory ? `${selectedCategory} ($)` : 'No Category Selected',
                data: expenseValues,
                borderColor: selectedCategory ? 'rgb(54, 162, 235)' : 'rgb(150, 150, 150)', 
                backgroundColor: selectedCategory ? 'rgba(54, 162, 235, 0.2)' : 'rgba(150, 150, 150, 0.1)',
                tension: 0.1,
                fill: true
            }
        ]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    color: isDarkMode ? '#e2e8f0' : '#4a5568'
                }
            },
            title: {
                display: true,
                text: selectedCategory ? `Spending History for ${selectedCategory}` : 'Select an Expense Category to view history',
                color: isDarkMode ? '#e2e8f0' : '#4a5568'
            }
        },
        scales: {
            x: {
                ticks: {
                    color: isDarkMode ? '#cbd5e0' : '#4a5568'
                },
                grid: {
                    color: isDarkMode ? '#4a5568' : '#e2e8f0'
                }
            },
            y: {
                beginAtZero: true,
                ticks: {
                    color: isDarkMode ? '#cbd5e0' : '#4a5568'
                },
                grid: {
                    color: isDarkMode ? '#4a5568' : '#e2e8f0'
                }
            }
        }
    };

    if (individualExpenseChart) {
        individualExpenseChart.destroy();
    }

    individualExpenseChart = new Chart(individualExpenseChartCanvas, {
        type: 'line',
        data: chartData,
        options: chartOptions
    });

    // Store current selection to restore after category list is repopulated
    expenseCategorySelect.dataset.lastSelected = selectedCategory;
}

// Event listener for expense category selection change
expenseCategorySelect.addEventListener('change', (event) => {
    updateIndividualExpenseChart(event.target.value);
});

// Re-render chart on theme change to update colors
themeToggle.addEventListener('click', () => {
    // Give a slight delay to allow CSS transition to apply to body
    setTimeout(() => {
        updateChart();
        updateIndividualExpenseChart(expenseCategorySelect.value);
    }, 100);
});

/**
 * Simple custom alert function to replace window.alert().
 * Displays a message temporarily on the screen.
 * @param {string} message - The message to display.
 * @param {string} type - 'success' or 'error' (optional, for styling).
 */
function alertUser(message, type = 'success') {
    const alertBox = document.createElement('div');
    alertBox.textContent = message;
    alertBox.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 10px 20px;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        opacity: 0;
        transition: opacity 0.5s ease-in-out;
    `;

    if (type === 'success') {
        alertBox.style.backgroundColor = '#4CAF50'; 
    } else if (type === 'error') {
        alertBox.style.backgroundColor = '#f44336'; 
    } else {
        alertBox.style.backgroundColor = '#333'; 
    }

    document.body.appendChild(alertBox);

    setTimeout(() => {
        alertBox.style.opacity = '1';
    }, 10); 

    setTimeout(() => {
        alertBox.style.opacity = '0';
        alertBox.addEventListener('transitionend', () => alertBox.remove());
    }, 3000); 
}