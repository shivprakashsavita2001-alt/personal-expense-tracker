// Select HTML elements
const transactionForm = document.querySelector("#transactionForm");

const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeInput = document.querySelector("#type");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");

const balanceElement = document.querySelector("#balance");
const totalIncomeElement = document.querySelector("#totalIncome");
const totalExpensesElement = document.querySelector("#totalExpenses");

const transactionList = document.querySelector("#transactionList");
const filterType = document.querySelector("#filterType");
const monthFilter = document.querySelector("#monthFilter");
const allMonthsBtn = document.querySelector("#allMonthsBtn");

const categoryBreakdown = document.querySelector("#categoryBreakdown");
const emptyBreakdown = document.querySelector("#emptyBreakdown");

const emptyMessage = document.querySelector("#emptyMessage");
const formMessage = document.querySelector("#formMessage");

// Store transactions and filters
let transactions = [];
let currentFilter = "all";
let selectedMonth = new Date().toISOString().slice(0, 7); // Default: Current Month (YYYY-MM)

// Set initial defaults
monthFilter.value = selectedMonth;
dateInput.valueAsDate = new Date();

// Save transactions to Local Storage
function saveTransactions() {
    localStorage.setItem(
        "expenseTransactions",
        JSON.stringify(transactions)
    );
}

// Load saved transactions
function loadTransactions() {
    const savedData = localStorage.getItem("expenseTransactions");

    if (savedData === null) {
        return;
    }

    try {
        const parsedData = JSON.parse(savedData);

        if (Array.isArray(parsedData)) {
            transactions = parsedData;
        }
    } catch (error) {
        transactions = [];
    }
}

// Format amounts as Indian currency
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
}

// Get transactions filtered by selected Month
function getMonthTransactions() {
    if (selectedMonth === "") {
        return transactions;
    }

    return transactions.filter(
        transaction => transaction.date.startsWith(selectedMonth)
    );
}

// Calculate income, expenses and balance for the selected month
function calculateTotals(monthTransactions) {
    const totalIncome = monthTransactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const totalExpenses = monthTransactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const balance = totalIncome - totalExpenses;

    balanceElement.textContent = formatCurrency(balance);
    totalIncomeElement.textContent = formatCurrency(totalIncome);
    totalExpensesElement.textContent = formatCurrency(totalExpenses);
}

// Render Category-Wise Expense Breakdown Chart
function renderCategoryBreakdown(monthTransactions) {
    categoryBreakdown.replaceChildren();

    const expenses = monthTransactions.filter(
        transaction => transaction.type === "expense"
    );

    const totalExpenseAmount = expenses.reduce(
        (sum, transaction) => sum + transaction.amount,
        0
    );

    if (expenses.length === 0 || totalExpenseAmount === 0) {
        emptyBreakdown.hidden = false;
        return;
    }

    emptyBreakdown.hidden = true;

    // Group totals by category
    const categoryTotals = {};
    expenses.forEach(transaction => {
        categoryTotals[transaction.category] =
            (categoryTotals[transaction.category] || 0) + transaction.amount;
    });

    // Sort categories from highest spend to lowest
    const sortedCategories = Object.entries(categoryTotals).sort(
        (a, b) => b[1] - a[1]
    );

    sortedCategories.forEach(([category, amount]) => {
        const percentage = Math.round((amount / totalExpenseAmount) * 100);

        const item = document.createElement("div");
        item.className = "breakdown-item";

        const top = document.createElement("div");
        top.className = "breakdown-top";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = category;

        const valueSpan = document.createElement("span");
        valueSpan.className = "breakdown-meta";
        valueSpan.textContent = `${formatCurrency(amount)} (${percentage}%)`;

        top.append(nameSpan, valueSpan);

        const track = document.createElement("div");
        track.className = "progress-track";

        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = `${percentage}%`;

        track.append(fill);
        item.append(top, track);
        categoryBreakdown.append(item);
    });
}

// Display transactions on the page
function renderTransactions() {
    transactionList.replaceChildren();

    const monthTransactions = getMonthTransactions();

    const visibleTransactions = currentFilter === "all"
        ? monthTransactions
        : monthTransactions.filter(
            transaction => transaction.type === currentFilter
        );

    visibleTransactions.forEach(transaction => {
        const item = document.createElement("article");
        item.className = "transaction-item";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const description = document.createElement("p");
        description.className = "transaction-description";
        description.textContent = transaction.description;

        const meta = document.createElement("p");
        meta.className = "transaction-meta";
        meta.textContent = `${transaction.category} · ${transaction.date}`;

        info.append(description, meta);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("span");
        amount.className = `transaction-amount ${transaction.type}`;

        const sign = transaction.type === "income" ? "+" : "-";
        amount.textContent = `${sign}${formatCurrency(transaction.amount)}`;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.id = transaction.id;

        right.append(amount, deleteButton);
        item.append(info, right);

        transactionList.append(item);
    });

    emptyMessage.hidden = visibleTransactions.length > 0;

    calculateTotals(monthTransactions);
    renderCategoryBreakdown(monthTransactions);
}

// Add a new transaction
transactionForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (
        description === "" ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        date === ""
    ) {
        formMessage.textContent = "Please enter valid transaction details.";
        return;
    }

    const transaction = {
        id: Date.now(),
        description: description,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    transactions.unshift(transaction);
    saveTransactions();

    transactionForm.reset();
    dateInput.valueAsDate = new Date();
    formMessage.textContent = "";

    // Switch view to the month of the newly added transaction
    selectedMonth = date.slice(0, 7);
    monthFilter.value = selectedMonth;
    allMonthsBtn.classList.remove("active");

    renderTransactions();
});

// Filter by Type (All / Income / Expense)
filterType.addEventListener("change", function () {
    currentFilter = filterType.value;
    renderTransactions();
});

// Filter by Month
monthFilter.addEventListener("change", function () {
    selectedMonth = monthFilter.value;
    allMonthsBtn.classList.toggle("active", selectedMonth === "");
    renderTransactions();
});

// Show All Months
allMonthsBtn.addEventListener("click", function () {
    selectedMonth = "";
    monthFilter.value = "";
    allMonthsBtn.classList.add("active");
    renderTransactions();
});

// Delete a transaction using event delegation
transactionList.addEventListener("click", function (event) {
    const deleteButton = event.target.closest(".delete-btn");

    if (!deleteButton) {
        return;
    }

    const transactionId = Number(deleteButton.dataset.id);

    transactions = transactions.filter(
        transaction => transaction.id !== transactionId
    );

    saveTransactions();
    renderTransactions();
});

// Load saved data and display the initial UI
loadTransactions();
renderTransactions();