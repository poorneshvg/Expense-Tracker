// ========================================
// SPENDWISE - EXPENSE TRACKER
// ========================================

// GET HTML ELEMENTS

const menuButton = document.getElementById("menuButton");
const transactionMenu = document.getElementById("transactionMenu");

const dashboardPage = document.getElementById("dashboardPage");
const transactionPage = document.getElementById("transactionPage");

const totalBalance = document.getElementById("totalBalance");
const recentTransactions = document.getElementById("recentTransactions");

const allTransactionsButton = document.getElementById("allTransactionsButton");
const historyContainer = document.getElementById("historyContainer");

const previousMonth = document.getElementById("previousMonth");
const nextMonth = document.getElementById("nextMonth");

const monthTitle = document.getElementById("monthTitle");
const monthlyTransactions = document.getElementById("monthlyTransactions");
const monthTotal = document.getElementById("monthTotal");

const pageTitle = document.getElementById("pageTitle");
const newUpdateButton = document.getElementById("newUpdateButton");

const typeOptions = document.getElementById("typeOptions");
const transactionForm = document.getElementById("transactionForm");

const transactionType = document.getElementById("transactionType");
const transactionDate = document.getElementById("transactionDate");
const amount = document.getElementById("amount");
const personName = document.getElementById("personName");
const personLabel = document.getElementById("personLabel");
const purpose = document.getElementById("purpose");

const formTitle = document.getElementById("formTitle");
const categoryTransactions = document.getElementById("categoryTransactions");


// ========================================
// DATA STORAGE
// ========================================

let transactions = [];

try {
    transactions = JSON.parse(
        localStorage.getItem("spendwiseTransactions")
    ) || [];
} catch (error) {
    transactions = [];
}

let currentCategory = "bank";

// 0 = Current month, -1 = Previous month, etc.
let monthOffset = 0;

let methodChart = null;
let incomeExpenseChart = null;


// ========================================
// SAVE DATA
// ========================================

function saveTransactions() {
    try {
        localStorage.setItem(
            "spendwiseTransactions",
            JSON.stringify(transactions)
        );
    } catch (error) {
        alert("Unable to save transaction. Browser storage may be full.");
        return false;
    }

    return true;
}


// ========================================
// DATE FUNCTIONS
// ========================================

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getMonthDate(offset = 0) {
    const date = new Date();

    date.setDate(1);
    date.setMonth(date.getMonth() + offset);

    return date;
}

function formatDate(dateString) {
    const date = new Date(dateString + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatMonth(date) {
    return date.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });
}


// ========================================
// RUPEE FORMAT
// ========================================

function formatMoney(value) {
    return "₹" + Number(value).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// ========================================
// SORT TRANSACTIONS
// ========================================

function getSortedTransactions(list = transactions) {
    return [...list].sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);

        if (dateCompare !== 0) {
            return dateCompare;
        }

        return b.createdAt - a.createdAt;
    });
}


// ========================================
// TOTAL CURRENT BALANCE
// ========================================

function calculateBalance() {

    let balance = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "income") {
            balance += transaction.amount;
        } else {
            balance -= transaction.amount;
        }

    });

    totalBalance.textContent = formatMoney(balance);
}


// ========================================
// TRANSACTION DISPLAY
// ========================================

function createTransactionHTML(transaction) {

    const isIncome = transaction.type === "income";

    const colorClass = isIncome ? "income" : "expense";

    const symbol = isIncome ? "+" : "-";

    const method = transaction.category === "bank"
        ? "🏦 Bank"
        : "💵 Cash";

    const personText = isIncome
        ? "From: "
        : "To: ";

    return `
        <div class="transaction-item">

            <div class="transaction-info">

                <h4>${escapeHTML(transaction.purpose || (isIncome ? "Income" : "Expense"))}</h4>

                <p>
                    ${method} |
                    ${personText}${escapeHTML(transaction.person)}
                </p>

                <p>${formatDate(transaction.date)}</p>

            </div>

            <div class="transaction-amount ${colorClass}">
                ${symbol}${formatMoney(transaction.amount)}
                <p>${isIncome ? "Income" : "Expenditure"}</p>
            </div>

        </div>
    `;
}


// Prevent user-entered text from being treated as HTML.

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// ========================================
// LAST 5 TRANSACTIONS
// ========================================

function displayRecentTransactions() {

    const latest = getSortedTransactions().slice(0, 5);

    if (latest.length === 0) {

        recentTransactions.innerHTML =
            `<p class="empty">No transactions yet. Start adding your transactions!</p>`;

        return;
    }

    recentTransactions.innerHTML = latest
        .map(createTransactionHTML)
        .join("");
}


// ========================================
// ALL TRANSACTIONS - MONTHLY HISTORY
// ========================================

allTransactionsButton.addEventListener("click", () => {

    historyContainer.classList.toggle("hidden");

    if (!historyContainer.classList.contains("hidden")) {
        displayMonthlyTransactions();
    }

    allTransactionsButton.textContent =
        historyContainer.classList.contains("hidden")
            ? "📋 All Transactions"
            : "✖ Close Transaction History";

});


function displayMonthlyTransactions() {

    const selectedMonth = getMonthDate(monthOffset);

    const year = selectedMonth.getFullYear();
    const month = selectedMonth.getMonth();

    monthTitle.textContent = formatMonth(selectedMonth);

    // Show previous button always.
    // Show next button only when viewing a past month.

    previousMonth.classList.remove("hidden");

    nextMonth.classList.toggle("hidden", monthOffset === 0);

    const monthlyData = getSortedTransactions().filter(transaction => {

        const date = new Date(transaction.date + "T00:00:00");

        return date.getFullYear() === year &&
               date.getMonth() === month;

    });

    if (monthlyData.length === 0) {

        monthlyTransactions.innerHTML =
            `<p class="empty">No transactions available for this month.</p>`;

        monthTotal.textContent = "No transactions";

        return;
    }

    monthlyTransactions.innerHTML = monthlyData
        .map(createTransactionHTML)
        .join("");

    let income = 0;
    let expense = 0;

    monthlyData.forEach(transaction => {

        if (transaction.type === "income") {
            income += transaction.amount;
        } else {
            expense += transaction.amount;
        }

    });

    monthTotal.innerHTML = `
        <span class="income">Income: ${formatMoney(income)}</span><br>
        <span class="expense">Expenses: ${formatMoney(expense)}</span><br>
        Net: ${formatMoney(income - expense)}
    `;
}


// PREVIOUS MONTH

previousMonth.addEventListener("click", () => {

    monthOffset--;

    displayMonthlyTransactions();

});


// NEXT MONTH

nextMonth.addEventListener("click", () => {

    if (monthOffset < 0) {
        monthOffset++;
    }

    displayMonthlyTransactions();

});


// ========================================
// UPDATE TRANSACTION MENU
// ========================================

menuButton.addEventListener("click",function()
{
    transactionMenu.classList.toggle("active");
});


// ========================================
// OPEN BANK / CASH PAGE
// ========================================

function openPage(category) {

    currentCategory = category;

    dashboardPage.classList.add("hidden");
    transactionPage.classList.remove("hidden");

    transactionMenu.classList.remove("active");

    pageTitle.textContent =
        category === "bank"
            ? "🏦 Bank Transactions"
            : "💵 Cash Transactions";

    transactionForm.classList.add("hidden");
    typeOptions.classList.add("hidden");

    displayCategoryTransactions();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// ========================================
// RETURN TO DASHBOARD
// ========================================

function goHome() {

    transactionPage.classList.add("hidden");
    dashboardPage.classList.remove("hidden");

    typeOptions.classList.add("hidden");
    transactionForm.classList.add("hidden");

    menuButton.focus();

    refreshDashboard();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// ========================================
// NEW UPDATE BUTTON
// ========================================

newUpdateButton.addEventListener("click", () => {

    typeOptions.classList.toggle("hidden");

    transactionForm.classList.add("hidden");

});


// ========================================
// SHOW INCOME / EXPENSE FORM
// ========================================

function showForm(type) {

    transactionType.value = type;

    transactionForm.classList.remove("hidden");

    typeOptions.classList.add("hidden");

    formTitle.textContent =
        type === "income"
            ? "➕ Add New Income"
            : "➖ Add New Expense";

    personLabel.textContent =
        type === "income" ? "From:" : "To:";

    personName.placeholder =
        type === "income"
            ? "Enter from whom amount received"
            : "Enter to whom amount paid";

    transactionDate.value = getToday();

    // Future dates are not allowed.

    transactionDate.max = getToday();

    amount.value = "";
    personName.value = "";
    purpose.value = "";

    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// ========================================
// CANCEL FORM
// ========================================

document.getElementById("cancelForm").addEventListener("click", () => {

    transactionForm.reset();

    transactionForm.classList.add("hidden");

});


// ========================================
// SAVE NEW TRANSACTION
// ========================================

transactionForm.addEventListener("submit", event => {

    event.preventDefault();

    const type = transactionType.value;
    const date = transactionDate.value;
    const enteredAmount = Number(amount.value);
    const person = personName.value.trim();
    const transactionPurpose = purpose.value.trim();

    // VALIDATION

    if (!date || date > getToday()) {

        alert("Please select a valid transaction date.");

        return;
    }

    if (!Number.isFinite(enteredAmount) || enteredAmount < 1) {

        alert("Minimum transaction amount must be ₹1.");

        return;
    }

    if (!person) {

        alert("Please enter the From / To name.");

        return;
    }

    // CREATE TRANSACTION

    const newTransaction = {

        id: Date.now() + Math.random(),

        category: currentCategory,

        type: type,

        date: date,

        amount: Math.round((enteredAmount + Number.EPSILON) * 100) / 100,

        person: person,

        purpose: transactionPurpose,

        createdAt: Date.now()

    };


    // ADD TO STORAGE

    transactions.push(newTransaction);

    if (!saveTransactions()) {
        transactions.pop();
        return;
    }

    alert("Transaction successfully updated!");


    // RESET FORM

    transactionForm.reset();

    transactionForm.classList.add("hidden");

    typeOptions.classList.add("hidden");


    // UPDATE ALL RELEVANT PLACES

    refreshDashboard();

    displayCategoryTransactions();

    if (!historyContainer.classList.contains("hidden")) {
        displayMonthlyTransactions();
    }

});


// ========================================
// BANK / CASH TRANSACTION HISTORY
// ========================================

function displayCategoryTransactions() {

    const categoryData = getSortedTransactions().filter(transaction => {

        return transaction.category === currentCategory;

    }).slice(0, 10);

    if (categoryData.length === 0) {

        categoryTransactions.innerHTML =
            `<p class="empty">No transactions found. Click New Update to add one.</p>`;

        return;
    }

    categoryTransactions.innerHTML = categoryData
        .map(createTransactionHTML)
        .join("");

}


// ========================================
// REFRESH DASHBOARD
// ========================================

function refreshDashboard() {

    calculateBalance();

    displayRecentTransactions();

    updateCharts();

}


// ========================================
// FINANCIAL CHARTS
// ========================================

function updateCharts() {

    if (typeof Chart === "undefined") {
        return;
    }

    // BANK AND CASH TOTALS

    let bankIncome = 0;
    let bankExpense = 0;

    let cashIncome = 0;
    let cashExpense = 0;

    transactions.forEach(transaction => {

        if (transaction.category === "bank") {

            if (transaction.type === "income") {
                bankIncome += transaction.amount;
            } else {
                bankExpense += transaction.amount;
            }

        } else {

            if (transaction.type === "income") {
                cashIncome += transaction.amount;
            } else {
                cashExpense += transaction.amount;
            }

        }

    });


    // DESTROY OLD BAR CHART

    if (methodChart) {
        methodChart.destroy();
    }


    // BANK VS CASH BAR CHART

    methodChart = new Chart(
        document.getElementById("methodChart"),
        {
            type: "bar",

            data: {

                labels: ["Bank", "Cash"],

                datasets: [

                    {
                        label: "Income",
                        data: [bankIncome, cashIncome],
                        backgroundColor: "#38e69b",
                        borderRadius: 8
                    },

                    {
                        label: "Expenditure",
                        data: [bankExpense, cashExpense],
                        backgroundColor: "#ff637c",
                        borderRadius: 8
                    }

                ]

            },

            options: {

                responsive: true,

                maintainAspectRatio: true,

                plugins: {

                    legend: {
                        labels: {
                            color: "#ffffff"
                        }
                    }

                },

                scales: {

                    x: {
                        ticks: {
                            color: "#ffffff"
                        },
                        grid: {
                            color: "#ffffff15"
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "#ffffff"
                        },
                        grid: {
                            color: "#ffffff15"
                        }
                    }

                }

            }

        }
    );


    // ====================================
    // INCOME VS EXPENDITURE LINE CHART
    // ====================================

    const sorted = [...transactions].sort((a, b) => {

        const dateCompare = a.date.localeCompare(b.date);

        if (dateCompare !== 0) {
            return dateCompare;
        }

        return a.createdAt - b.createdAt;

    });


    const labels = sorted.map(transaction =>
        formatDate(transaction.date)
    );

    const incomeData = sorted.map(transaction =>
        transaction.type === "income" ? transaction.amount : null
    );

    const expenseData = sorted.map(transaction =>
        transaction.type === "expense" ? transaction.amount : null
    );


    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }


    incomeExpenseChart = new Chart(
        document.getElementById("incomeExpenseChart"),
        {

            type: "line",

            data: {

                labels: labels,

                datasets: [

                    {
                        label: "Income",
                        data: incomeData,
                        borderColor: "#38e69b",
                        backgroundColor: "#38e69b",
                        tension: 0.3,
                        showLine: true,
                        spanGaps: true,
                        borderwidth: 3,


                    },

                    {
                        label: "Expenditure",
                        data: expenseData,
                        borderColor: "#ff637c",
                        backgroundColor: "#ff637c",
                        tension: 0.3,
                        spanGaps: true,
                        showLine: true,
                        borderwidth: 3,

                    }

                ]

            },

            options: {

                responsive: true,

                maintainAspectRatio: true,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {

                    legend: {
                        labels: {
                            color: "#ffffff"
                        }
                    }

                },

                scales: {

                    x: {
                        ticks: {
                            color: "#ffffff",
                            maxRotation: 45
                        },
                        grid: {
                            color: "#ffffff15"
                        }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "#ffffff"
                        },
                        grid: {
                            color: "#ffffff15"
                        }
                    }

                }

            }

        }
    );

}


// ========================================
// INITIALIZE WEBSITE
// ========================================

transactionDate.max = getToday();

refreshDashboard();