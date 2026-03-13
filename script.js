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

// Escape HTML để tránh XSS khi chèn dữ liệu người dùng vào innerHTML
const escapeHtml = (value) => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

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
    <p><strong>Khách hàng:</strong> ${escapeHtml(customerName)}</p>
    <p><strong>Mã khách hàng:</strong> ${escapeHtml(customerCode)}</p>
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

// Dữ liệu lọc hiện tại, dùng để vẽ lại biểu đồ khi resize
let currentFilteredHistory = [];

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
  } else if (filteredHistory.length === 0) {
    historyBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty">Không tìm thấy dữ liệu cho mã khách hàng này</td>
      </tr>
    `;
  } else {
    historyBody.innerHTML = filteredHistory
      .map((item) => {
        return `
          <tr>
            <td>${escapeHtml(item.time)}</td>
            <td>${escapeHtml(item.customerName)}</td>
            <td>${escapeHtml(item.customerCode)}</td>
            <td>${Number(item.consumption)}</td>
            <td>${formatMoney(item.total)} VND</td>
          </tr>
        `;
      })
      .join("");
  }

  // Lưu và cập nhật biểu đồ theo dữ liệu đang hiển thị
  currentFilteredHistory = filteredHistory;
  renderChart(filteredHistory);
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

// ======================== BIỂU ĐỒ ========================

// Lưu vị trí các cột để xử lý hover
let chartBars = [];

// Định dạng rút gọn cho trục Y
const formatMoneyShort = (value) => {
  if (value >= 1_000_000) {
    return (value / 1_000_000).toFixed(1).replace(".", ",") + " tr";
  }
  if (value >= 1_000) {
    return (value / 1_000).toFixed(0) + "k";
  }
  return String(Math.round(value));
};

// Cắt nhãn dài quá
const truncateLabel = (text, maxLen) => {
  if (!text || text.length <= maxLen) return text;
  return text.slice(0, maxLen) + "…";
};

// Lấy ngày/tháng ngắn từ chuỗi toLocaleString vi-VN
const shortDate = (timeStr) => {
  const commaIdx = timeStr.indexOf(",");
  const datePart = commaIdx >= 0 ? timeStr.slice(commaIdx + 1).trim() : timeStr;
  const parts = datePart.split("/");
  return parts.length >= 2 ? parts[0].trim() + "/" + parts[1].trim() : datePart;
};

function renderChart(displayData) {
  const canvas = document.getElementById("consumptionChart");
  const chartEmpty = document.getElementById("chart-empty");

  if (!displayData || displayData.length === 0) {
    canvas.classList.add("hidden");
    chartEmpty.classList.remove("hidden");
    chartBars = [];
    return;
  }

  canvas.classList.remove("hidden");
  chartEmpty.classList.add("hidden");

  // Hiển thị từ cũ đến mới (đọc trái → phải)
  const data = [...displayData].reverse();

  const ctx = canvas.getContext("2d");
  const dpr = Math.max(window.devicePixelRatio || 1, 1);
  const containerW = canvas.parentElement.clientWidth || 600;
  const H_LOGICAL = 280;

  canvas.width = Math.round(containerW * dpr);
  canvas.height = Math.round(H_LOGICAL * dpr);
  canvas.style.width = containerW + "px";
  canvas.style.height = H_LOGICAL + "px";
  ctx.scale(dpr, dpr);

  const W = containerW;
  const H = H_LOGICAL;
  const ML = 82;  // margin left (trục Y)
  const MR = 16;
  const MT = 18;
  const MB = 52;  // margin bottom (nhãn X)
  const chartW = W - ML - MR;
  const chartH = H - MT - MB;

  const maxTotal = Math.max(...data.map((d) => d.total), 1);
  const niceMax = maxTotal * 1.18;

  ctx.clearRect(0, 0, W, H);

  // Lưới ngang và nhãn trục Y
  const gridCount = 4;
  ctx.font = "11px 'Segoe UI', Tahoma, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";

  for (let i = 0; i <= gridCount; i++) {
    const ratio = i / gridCount;
    const yL = MT + chartH - ratio * chartH;

    ctx.strokeStyle = "#deeaf7";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ML, yL);
    ctx.lineTo(ML + chartW, yL);
    ctx.stroke();

    ctx.fillStyle = "#6b87a0";
    ctx.fillText(formatMoneyShort(ratio * niceMax), ML - 6, yL);
  }

  // Đường trục Y
  ctx.strokeStyle = "#b8d0e8";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ML, MT);
  ctx.lineTo(ML, MT + chartH);
  ctx.stroke();

  // Tính kích thước cột
  const barCount = data.length;
  const barW = Math.max(18, Math.min(70, (chartW * 0.82) / barCount));
  const gap = (chartW - barW * barCount) / (barCount + 1);
  const maxIdx = data.reduce(
    (best, d, i, arr) => (d.total > arr[best].total ? i : best),
    0
  );

  chartBars = [];

  data.forEach((item, i) => {
    const barH = Math.max(2, (item.total / niceMax) * chartH);
    const bx = ML + gap + i * (barW + gap);
    const by = MT + chartH - barH;
    const isMax = i === maxIdx;

    const grad = ctx.createLinearGradient(bx, by, bx, MT + chartH);
    if (isMax) {
      grad.addColorStop(0, "#0a3880");
      grad.addColorStop(1, "#1253a4");
    } else {
      grad.addColorStop(0, "#1f6fd1");
      grad.addColorStop(1, "#82b0e8");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(bx, by, barW, barH, [5, 5, 0, 0]);
    } else {
      ctx.rect(bx, by, barW, barH);
    }
    ctx.fill();

    // Lưu vị trí để kiểm tra hover
    chartBars.push({ x: bx, y: by, w: barW, h: barH, item });

    // Nhãn trục X
    const cx = bx + barW / 2;
    ctx.fillStyle = "#5d7591";
    ctx.font = "10px 'Segoe UI', Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(truncateLabel(item.customerName, 7), cx, MT + chartH + 6);
    ctx.fillStyle = "#8aabb8";
    ctx.fillText(shortDate(item.time), cx, MT + chartH + 18);
  });
}

function setupChartTooltip() {
  const canvas = document.getElementById("consumptionChart");
  const tooltip = document.getElementById("chart-tooltip");

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const hit = chartBars.find(
      (bar) => mx >= bar.x && mx <= bar.x + bar.w && my >= bar.y && my <= bar.y + bar.h
    );

    if (hit) {
      tooltip.innerHTML =
        "<strong>" + escapeHtml(hit.item.customerName) + "</strong><br>" +
        "Mã KH: " + escapeHtml(hit.item.customerCode) + "<br>" +
        "Tiêu thụ: " + Number(hit.item.consumption) + " kWh<br>" +
        "Tổng tiền: " + formatMoney(hit.item.total) + " VND";

      const wrapRect = canvas.parentElement.getBoundingClientRect();
      let tx = e.clientX - wrapRect.left + 14;
      let ty = e.clientY - wrapRect.top - 14;
      const tipW = 215;
      if (tx + tipW > wrapRect.width) {
        tx = e.clientX - wrapRect.left - tipW - 14;
      }
      if (ty < 0) ty = 0;

      tooltip.style.left = tx + "px";
      tooltip.style.top = ty + "px";
      tooltip.classList.remove("hidden");
      canvas.style.cursor = "pointer";
    } else {
      tooltip.classList.add("hidden");
      canvas.style.cursor = "default";
    }
  });

  canvas.addEventListener("mouseleave", () => {
    tooltip.classList.add("hidden");
  });
}

// Vẽ lại biểu đồ khi resize cửa sổ
window.addEventListener("resize", () => {
  renderChart(currentFilteredHistory);
});

// ======================== NÚt IN HÓA ĐƠN ========================
document.getElementById("printBtn").addEventListener("click", () => {
  document.getElementById("print-date").textContent =
    "Ngày in: " + new Date().toLocaleString("vi-VN");
  window.print();
});

setupChartTooltip();
renderHistory();
