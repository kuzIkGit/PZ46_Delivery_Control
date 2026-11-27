
"use strict";

const list = document.querySelector("#parcel-list");
const status = document.querySelector("#status");
const summary = document.querySelector("#summary");
const scenario = document.querySelector("#scenario");
const loadButton = document.querySelector("#load-button");
const cancelButton = document.querySelector("#cancel-button");

let activeController = null;
let serial = 0;

// Сообщение статуса
function setStatus(message, kind = "info") {
  status.textContent = message;
  status.dataset.kind = kind;
}

// TODO 1. Отображение доставок
function renderParcels(items) {
  list.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Доставок пока нет";
    list.append(empty);
    return;
  }

  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "parcel-card";

    [item.id, item.recipient, item.destination, item.state].forEach(value => {
      const p = document.createElement("p");
      p.textContent = value;
      card.append(p);
    });

    list.append(card);
  });
}

// TODO 2, 3, 4. Безопасная загрузка
async function loadParcels() {
  const currentSerial = ++serial;

  // Отменяем предыдущий запрос
  if (activeController) activeController.abort();

  const controller = new AbortController();
  activeController = controller;

  let timedOut = false;

  cancelButton.disabled = false;
  setStatus("Загрузка...");

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 2500);

  try {
    const response = await fetch(
      `/api/parcels?mode=${scenario.value}`,
      { signal: controller.signal }
    );

    if (currentSerial !== serial) return;

    if (!response.ok) {
      setStatus(`Ошибка сервера: HTTP ${response.status}`, "error");
      return;
    }

    const data = await response.json();

    if (currentSerial !== serial) return;

    if (!Array.isArray(data.items)) {
      throw new Error("Неверная структура ответа");
    }

    renderParcels(data.items);
    summary.textContent = `Найдено доставок: ${data.items.length}`;
    setStatus("Данные успешно загружены", "success");

  } catch (error) {
    if (currentSerial !== serial) return;

    if (error.name === "AbortError") {
      setStatus(
        timedOut ? "Время ожидания истекло" : "Запрос отменён пользователем",
        "error"
      );
    } else if (error instanceof SyntaxError) {
      setStatus("Сервер прислал некорректный JSON", "error");
    } else {
      setStatus(error.message || "Ошибка сети", "error");
    }

  } finally {
    clearTimeout(timer);

    // Старый запрос не меняет состояние нового
    if (currentSerial === serial) {
      activeController = null;
      cancelButton.disabled = true;
    }
  }
}

loadButton.addEventListener("click", loadParcels);

// TODO 5. Ручная отмена
cancelButton.addEventListener("click", () => {
  if (activeController) {
    activeController.abort();
  }
});

// Кнопка отмены недоступна до начала запроса
cancelButton.disabled = true;

