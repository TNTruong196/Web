const PRICING_TIERS = [
  { tier: 1, limit: 50, price: 1728 },
  { tier: 2, limit: 50, price: 1786 },
  { tier: 3, limit: 100, price: 2074 },
  { tier: 4, limit: 100, price: 2612 },
  { tier: 5, limit: 100, price: 2919 },
  { tier: 6, limit: Number.POSITIVE_INFINITY, price: 3015 }
];

const VAT_RATE = 0.1;
const MAX_CONSUMPTION = 1_000_000;
const HISTORY_KEY = "electricityHistory";
const HISTORY_LIMIT = 20;

const form = document.getElementById("electricity-form");
const resetBtn = document.getElementById("resetBtn");
const errorMessage = document.getElementById("error-message");
const resultCard = document.getElementById("result-card");
const resultMeta = document.getElementById("result-meta");
const detailBody = document.getElementById("detail-body");
const totals = document.getElementById("totals");
const historyBody = document.getElementById("history-body");
const historySearch = document.getElementById("historySearch");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const formatMoney = (value) => {
  return Number(value).toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const roundTo2Decimals = (value) => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

const getFormValues = () => {
  return {
    customerName: document.getElementById("customerName").value.trim(),
    customerCode: document.getElementById("customerCode").value.trim(),
    oldIndexRaw: document.getElementById("oldIndex").value.trim(),
    newIndexRaw: document.getElementById("newIndex").value.trim()
  };
};

const showError = (message) => {
  errorMessage.textContent = message;
  alert(message);
};

const clearError = () => {
  errorMessage.textContent = "";
};

function validateInput(values) {
  const { customerName, customerCode, oldIndexRaw, newIndexRaw } = values;

  if (!customerName || !customerCode || !oldIndexRaw || !newIndexRaw) {
    return { valid: false, message: "Vui lòng nhập đầy đủ thông tin." };
  }

  const integerPattern = /^\d+$/;
  if (!integerPattern.test(oldIndexRaw) || !integerPattern.test(newIndexRaw)) {
    return { valid: false, message: "Chỉ số điện chỉ được nhập chữ số nguyên không âm." };
  }

  const oldIndex = Number(oldIndexRaw);
  const newIndex = Number(newIndexRaw);

  if (!Number.isFinite(oldIndex) || !Number.isFinite(newIndex)) {
    return { valid: false, message: "Chỉ số điện phải là số hợp lệ." };
  }

  if (!Number.isInteger(oldIndex) || !Number.isInteger(newIndex)) {
    return { valid: false, message: "Chỉ số điện phải là số nguyên." };
  }

  if (oldIndex < 0 || newIndex < 0) {
    return { valid: false, message: "Chỉ số điện không được âm." };
  }

  if (newIndex < oldIndex) {
    return { valid: false, message: "Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ." };
  }

  const consumption = calculateConsumption(oldIndex, newIndex);
  if (consumption > MAX_CONSUMPTION) {
    return { valid: false, message: "Số điện tiêu thụ vượt quá giới hạn 1,000,000 kWh." };
  }

  return {
    valid: true,
    data: {
      customerName,
      customerCode,
      oldIndex,
      newIndex,
      consumption
    }
  };
}

function calculateConsumption(oldIndex, newIndex) {
  return newIndex - oldIndex;
}

function calculateElectricityCost(consumption) {
  let remaining = consumption;
  let totalBeforeTax = 0;
  const details = [];

  for (const tierConfig of PRICING_TIERS) {
    if (remaining <= 0) {
      break;
    }

    const kwhInTier = Math.min(remaining, tierConfig.limit);
    const amount = roundTo2Decimals(kwhInTier * tierConfig.price);

    details.push({
      tier: tierConfig.tier,
      kwh: kwhInTier,
      price: tierConfig.price,
      amount
    });

    totalBeforeTax += amount;
    remaining -= kwhInTier;
  }

  return {
    details,
    totalBeforeTax: roundTo2Decimals(totalBeforeTax)
  };
}

function calculateVAT(totalBeforeTax) {
  return roundTo2Decimals(totalBeforeTax * VAT_RATE);
}

function renderResult(calculation) {
  const {
    customerName,
    customerCode,
    oldIndex,
    newIndex,
    consumption,
    details,
    totalBeforeTax,
    vat,
    total
  } = calculation;

  resultMeta.innerHTML = `
    <p><strong>Khách hàng:</strong> ${customerName}</p>
    <p><strong>Mã khách hàng:</strong> ${customerCode}</p>
    <p><strong>Chỉ số cũ:</strong> ${oldIndex} | <strong>Chỉ số mới:</strong> ${newIndex}</p>
    <p><strong>Số điện tiêu thụ:</strong> ${consumption} kWh</p>
  `;

  detailBody.innerHTML = details
    .map((item) => {
      return `
        <tr>
          <td>Bậc ${item.tier}</td>
          <td>${item.kwh}</td>
          <td>${formatMoney(item.price)}</td>
          <td>${formatMoney(item.amount)}</td>
        </tr>
      `;
    })
    .join("");

  totals.innerHTML = `
    <p><strong>Tổng trước thuế:</strong> ${formatMoney(totalBeforeTax)} VND</p>
    <p><strong>VAT (10%):</strong> ${formatMoney(vat)} VND</p>
    <p><strong>TỔNG TIỀN:</strong> ${formatMoney(total)} VND</p>
  `;

  resultCard.classList.remove("hidden");
}

const getHistory = () => {
  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveHistory = (record) => {
  const oldHistory = getHistory();
  const nextHistory = [record, ...oldHistory].slice(0, HISTORY_LIMIT);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
};

const normalizeText = (value) => {
  return value.trim().toLowerCase();
};

const renderHistory = () => {
  const history = getHistory();
  const keyword = normalizeText(historySearch.value);
  const filteredHistory = keyword
    ? history.filter((item) => normalizeText(item.customerCode).includes(keyword))
    : history;

  if (history.length === 0) {
    historyBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty">Chưa có dữ liệu</td>
      </tr>
    `;
    return;
  }

  if (filteredHistory.length === 0) {
    historyBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty">Không tìm thấy dữ liệu cho mã khách hàng này</td>
      </tr>
    `;
    return;
  }

  historyBody.innerHTML = filteredHistory
    .map((item) => {
      return `
        <tr>
          <td>${item.time}</td>
          <td>${item.customerName}</td>
          <td>${item.customerCode}</td>
          <td>${item.consumption}</td>
          <td>${formatMoney(item.total)} VND</td>
        </tr>
      `;
    })
    .join("");
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();

  const values = getFormValues();
  const validation = validateInput(values);

  if (!validation.valid) {
    showError(validation.message);
    resultCard.classList.add("hidden");
    return;
  }

  const { customerName, customerCode, oldIndex, newIndex, consumption } = validation.data;
  const { details, totalBeforeTax } = calculateElectricityCost(consumption);
  const vat = calculateVAT(totalBeforeTax);
  const total = roundTo2Decimals(totalBeforeTax + vat);

  const calculation = {
    customerName,
    customerCode,
    oldIndex,
    newIndex,
    consumption,
    details,
    totalBeforeTax,
    vat,
    total
  };

  renderResult(calculation);

  saveHistory({
    time: new Date().toLocaleString("vi-VN"),
    customerName,
    customerCode,
    consumption,
    total
  });

  renderHistory();
});

resetBtn.addEventListener("click", () => {
  form.reset();
  clearError();
  resultCard.classList.add("hidden");
});

historySearch.addEventListener("input", () => {
  renderHistory();
});

clearHistoryBtn.addEventListener("click", () => {
  const isConfirmed = confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử không?");
  if (!isConfirmed) {
    return;
  }

  localStorage.removeItem(HISTORY_KEY);
  historySearch.value = "";
  renderHistory();
});

renderHistory();
