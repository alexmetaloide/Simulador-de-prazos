"use strict";

const STORAGE_KEY = "ultima-simulacao-marcenaria";
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const form = document.querySelector("#simulation-form");
const totalInput = document.querySelector("#total-value");
const withdrawalInput = document.querySelector("#withdrawal-value");
const profitInput = document.querySelector("#profit-percent");
const startDateInput = document.querySelector("#start-date");
const results = document.querySelector("#results");
const errorBox = document.querySelector("#form-error");
const errorText = document.querySelector("#error-text");

function todayInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function formatInputMoney(value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return (Number(digits) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseInputMoney(value) {
  if (!value) return 0;
  return Number(value.replace(/\./g, "").replace(",", "."));
}

function nextWithdrawalAfter(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  if (day < 5) return new Date(year, month, 5, 12);
  if (day < 20) return new Date(year, month, 20, 12);
  return new Date(year, month + 1, 5, 12);
}

function nextWithdrawal(date) {
  if (date.getDate() === 5) return new Date(date.getFullYear(), date.getMonth(), 20, 12);
  return new Date(date.getFullYear(), date.getMonth() + 1, 5, 12);
}

function differenceInDays(start, end) {
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endUtc - startUtc) / 86400000);
}

function buildSimulation(total, withdrawal, profitPercent, startDate) {
  const start = parseLocalDate(startDate);
  const profitAmount = Math.round(total * profitPercent) / 100;
  const availableBalance = Math.round((total - profitAmount) * 100) / 100;
  const safeCount = Math.floor((availableBalance + 0.000001) / withdrawal);
  const totalWithdrawn = Math.round(safeCount * withdrawal * 100) / 100;
  const remaining = Math.round((availableBalance - totalWithdrawn) * 100) / 100;
  const schedule = [];
  let balance = availableBalance;
  let currentDate = nextWithdrawalAfter(start);

  for (let index = 1; index <= safeCount; index += 1) {
    const after = Math.round((balance - withdrawal) * 100) / 100;
    schedule.push({
      number: index,
      date: currentDate,
      amount: withdrawal,
      balanceBefore: balance,
      balanceAfter: after,
      status: index === safeCount ? "Última retirada segura" : "Retirada segura",
    });
    balance = after;
    currentDate = nextWithdrawal(currentDate);
  }

  schedule.push({
    number: safeCount + 1,
    date: currentDate,
    amount: withdrawal,
    balanceBefore: balance,
    balanceAfter: balance,
    status: "Saldo insuficiente",
  });

  const deadline = safeCount > 0 ? schedule[safeCount - 1].date : null;
  return {
    total,
    withdrawal,
    profitPercent,
    profitAmount,
    availableBalance,
    safeCount,
    totalWithdrawn,
    remaining,
    deadline,
    nextInsufficientDate: currentDate,
    days: deadline ? differenceInDays(start, deadline) : 0,
    schedule,
  };
}

function showError(message) {
  results.hidden = true;
  errorText.textContent = message;
  errorBox.hidden = false;
}

function renderSchedule(schedule) {
  const body = document.querySelector("#schedule-body");
  body.replaceChildren();
  schedule.forEach((row) => {
    const tr = document.createElement("tr");
    if (row.status === "Saldo insuficiente") tr.className = "insufficient-row";
    const statusClass = row.status === "Saldo insuficiente" ? "alert" : row.status === "Última retirada segura" ? "last" : "safe";
    const cells = [
      ["Retirada", `#${row.number}`],
      ["Data", dateFormatter.format(row.date)],
      ["Valor", money.format(row.amount)],
      ["Saldo antes", money.format(row.balanceBefore)],
      ["Saldo depois", money.format(row.balanceAfter)],
    ];
    cells.forEach(([label, value]) => {
      const td = document.createElement("td");
      td.dataset.label = label;
      td.textContent = value;
      tr.append(td);
    });
    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Situação";
    const badge = document.createElement("span");
    badge.className = `status status-${statusClass}`;
    badge.textContent = row.status;
    statusCell.append(badge);
    tr.append(statusCell);
    body.append(tr);
  });
}

function renderResult(simulation) {
  const emptyResult = document.querySelector("#empty-result");
  const safeResult = document.querySelector("#safe-result");
  errorBox.hidden = true;
  results.hidden = false;

  if (simulation.safeCount === 0) {
    emptyResult.hidden = false;
    safeResult.hidden = true;
    document.querySelector("#empty-next-date").textContent = dateFormatter.format(simulation.nextInsufficientDate);
  } else {
    emptyResult.hidden = true;
    safeResult.hidden = false;
    const months = (simulation.days / 30.44).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    document.querySelector("#deadline-date").textContent = dateFormatter.format(simulation.deadline);
    document.querySelector("#deadline-days").textContent = `${simulation.days} ${simulation.days === 1 ? "dia" : "dias"}`;
    document.querySelector("#deadline-months").textContent = `${months} ${months === "1,0" ? "mês" : "meses"} aproximadamente`;
    document.querySelector("#profit-amount").textContent = money.format(simulation.profitAmount);
    document.querySelector("#profit-track").style.width = `${Math.max(3, simulation.profitPercent)}%`;
    const percent = simulation.profitPercent.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    document.querySelector("#profit-description").textContent = `${percent}% do serviço, protegido das retiradas.`;
    document.querySelector("#safe-count").textContent = simulation.safeCount;
    document.querySelector("#total-withdrawn").textContent = money.format(simulation.totalWithdrawn);
    document.querySelector("#remaining-balance").textContent = money.format(simulation.remaining);
    document.querySelector("#next-insufficient").textContent = dateFormatter.format(simulation.nextInsufficientDate);
  }

  renderSchedule(simulation.schedule);
  requestAnimationFrame(() => results.scrollIntoView({ behavior: "smooth", block: "start" }));
}

totalInput.addEventListener("input", (event) => { event.target.value = formatInputMoney(event.target.value); });
withdrawalInput.addEventListener("input", (event) => { event.target.value = formatInputMoney(event.target.value); });
profitInput.addEventListener("input", (event) => { event.target.value = event.target.value.replace(/[^0-9,.]/g, ""); });
profitInput.addEventListener("blur", () => { if (!profitInput.value.trim()) profitInput.value = "0"; });

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const total = parseInputMoney(totalInput.value);
  const withdrawal = parseInputMoney(withdrawalInput.value);
  const profit = Number(profitInput.value.replace(",", "."));
  if (!Number.isFinite(total) || total <= 0) return showError("Informe um valor total do serviço maior que zero.");
  if (!Number.isFinite(withdrawal) || withdrawal <= 0) return showError("Informe um valor de retirada maior que zero.");
  if (!Number.isFinite(profit) || profit < 0 || profit >= 100) return showError("Informe um percentual de lucro entre 0% e 99,99%.");
  if (!startDateInput.value) return showError("Informe a data de início do serviço.");

  const simulation = buildSimulation(total, withdrawal, profit, startDateInput.value);
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    totalValue: totalInput.value,
    withdrawalValue: withdrawalInput.value,
    profitPercent: profitInput.value,
    startDate: startDateInput.value,
  }));
  renderResult(simulation);
});

document.querySelector("#clear-button").addEventListener("click", () => {
  totalInput.value = "";
  withdrawalInput.value = "";
  profitInput.value = "0";
  startDateInput.value = todayInputValue();
  results.hidden = true;
  errorBox.hidden = true;
  localStorage.removeItem(STORAGE_KEY);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

startDateInput.value = todayInputValue();
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (saved) {
    totalInput.value = saved.totalValue || "";
    withdrawalInput.value = saved.withdrawalValue || "";
    profitInput.value = saved.profitPercent ?? "0";
    startDateInput.value = saved.startDate || todayInputValue();
  }
} catch {
  localStorage.removeItem(STORAGE_KEY);
}

window.Simulator = { buildSimulation, parseLocalDate };
