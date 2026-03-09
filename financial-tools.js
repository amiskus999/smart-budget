// financial-tools.js

// DOM Elements
const initialAmountInput = document.getElementById('initialAmount');
const monthlyContributionInput = document.getElementById('monthlyContribution');
const interestRateInput = document.getElementById('interestRate');
const yearsInput = document.getElementById('years');
const futureValueDisplay = document.getElementById('futureValue');
const totalContributedDisplay = document.getElementById('totalContributed');
const interestEarnedDisplay = document.getElementById('interestEarned');
const growthChartCanvas = document.getElementById('growthChart');

let growthChart;

document.addEventListener('DOMContentLoaded', () => {
    calculateAndRender();
});

// Listen for theme changes from theme.js
window.addEventListener('themeChanged', () => {
    calculateAndRender(); // Re-render chart for colors
});

// Calculation Logic
const inputs = [initialAmountInput, monthlyContributionInput, interestRateInput, yearsInput];
inputs.forEach(input => {
    input.addEventListener('input', (e) => {
        // Manually enforce maxlength for number inputs as browsers ignore it
        const maxLength = parseInt(e.target.getAttribute('maxlength'));
        if (!isNaN(maxLength) && maxLength > 0 && e.target.value.length > maxLength) {
            e.target.value = e.target.value.slice(0, maxLength);
        }

        // Validate max values
        if (e.target === interestRateInput && parseFloat(e.target.value) > 100) {
            e.target.value = 100;
        }
        if (e.target === yearsInput && parseFloat(e.target.value) > 100) {
            e.target.value = 100;
        }
        calculateAndRender();
    });
});

function calculateAndRender() {
    const initial = parseFloat(initialAmountInput.value) || 0;
    const monthly = parseFloat(monthlyContributionInput.value) || 0;
    const rate = parseFloat(interestRateInput.value) || 0;
    const years = parseFloat(yearsInput.value) || 0;

    const labels = [];
    const dataPoints = [];
    const contributedPoints = [];

    let currentBalance = initial;
    let totalContributed = initial;
    
    // Monthly rate
    const monthlyRate = rate / 100 / 12;
    const totalMonths = years * 12;

    // Initialize chart data
    labels.push('Start');
    dataPoints.push(initial);
    contributedPoints.push(initial);

    for (let m = 1; m <= totalMonths; m++) {
        currentBalance += monthly;
        currentBalance *= (1 + monthlyRate);
        totalContributed += monthly;

        // Add data point every year
        if (m % 12 === 0) {
            labels.push(`Year ${m / 12}`);
            dataPoints.push(currentBalance);
            contributedPoints.push(totalContributed);
        }
    }

    // Update Display
    futureValueDisplay.textContent = formatCurrency(currentBalance);
    totalContributedDisplay.textContent = formatCurrency(totalContributed);
    interestEarnedDisplay.textContent = formatCurrency(currentBalance - totalContributed);

    updateChart(labels, dataPoints, contributedPoints);
}

function formatCurrency(num) {
    // Use scientific notation for numbers with 11 or more digits (>= 10 billion)
    if (Math.abs(num) >= 1e10) {
        return '$' + num.toExponential(2);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
}

function updateChart(labels, totalData, contributedData) {
    const isDarkMode = document.body.classList.contains('dark');
    const textColor = isDarkMode ? '#e2e8f0' : '#4a5568';
    const gridColor = isDarkMode ? '#4a5568' : '#e2e8f0';

    if (growthChart) {
        growthChart.destroy();
    }

    growthChart = new Chart(growthChartCanvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Total Balance',
                    data: totalData,
                    borderColor: 'rgb(34, 197, 94)', // Green
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Principal Invested',
                    data: contributedData,
                    borderColor: 'rgb(59, 130, 246)', // Blue
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: textColor }
                },
                title: {
                    display: true,
                    text: 'Investment Growth Over Time',
                    color: textColor
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += formatCurrency(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                },
                y: {
                    ticks: { 
                        color: textColor,
                        callback: function(value) {
                            if (Math.abs(value) >= 1e10) {
                                return '$' + value.toExponential(1);
                            }
                            return '$' + value.toLocaleString();
                        }
                    },
                    grid: { color: gridColor },
                    beginAtZero: true
                }
            }
        }
    });
}