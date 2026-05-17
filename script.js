const saleForm = document.getElementById("saleForm");
const productInputs = document.getElementById("productInputs");
const rowsContainer = document.getElementById("rows");
const summaryRows = document.getElementById("summaryRows");
const summaryTotalSold = document.getElementById("summaryTotalSold");
const summaryTotalRevenue = document.getElementById("summaryTotalRevenue");

const products = [
  { key: "soml", name: "สอมล", price: 12 },
  { key: "jiw", name: "จิ๋ว", price: 12 },
  { key: "jok", name: "โจ๊ก", price: 16 },
  { key: "khanom", name: "ขนม", price: 16 },
  { key: "roll", name: "โรล", price: 50 },
  { key: "salad", name: "สลัด", price: 50 },
];

let items = [];

function createProductInputs() {
  productInputs.innerHTML = products
    .map(
      (product) => `
      <div class="product-card">
        <h3>${product.name}</h3>
        <div class="field-group">
          <label for="delivered-${product.key}">ส่ง</label>
          <input id="delivered-${product.key}" type="number" min="0" value="0" required />
        </div>
        <div class="field-group">
          <label for="remaining-${product.key}">เหลือ</label>
          <input id="remaining-${product.key}" type="number" min="0" value="0" required />
        </div>
        <div class="field-group">
          <label for="price-${product.key}">ราคา/ชิ้น</label>
          <input id="price-${product.key}" type="number" min="0" step="0.01" value="${product.price}" required />
        </div>
      </div>
    `
    )
    .join("");
}

function updateDetailTable() {
  rowsContainer.innerHTML = "";
  items.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.date}</td>
      <td>${item.name}</td>
      <td>${item.delivered}</td>
      <td>${item.remaining}</td>
      <td>${item.sold}</td>
      <td>${item.price.toFixed(2)}</td>
      <td>${item.revenue.toFixed(2)}</td>
    `;
    rowsContainer.appendChild(row);
  });
}

function updateSummaryTable() {
  const summary = products.map((product) => ({
    name: product.name,
    totalSold: 0,
    totalRevenue: 0,
  }));

  items.forEach((item) => {
    const entry = summary.find((row) => row.name === item.name);
    if (entry) {
      entry.totalSold += item.sold;
      entry.totalRevenue += item.revenue;
    }
  });

  summaryRows.innerHTML = "";
  let totalSold = 0;
  let totalRevenue = 0;

  summary.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.name}</td>
      <td>${row.totalSold}</td>
      <td>${row.totalRevenue.toFixed(2)}</td>
    `;
    summaryRows.appendChild(tr);

    totalSold += row.totalSold;
    totalRevenue += row.totalRevenue;
  });

  summaryTotalSold.textContent = totalSold;
  summaryTotalRevenue.textContent = totalRevenue.toFixed(2);
}

saleForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const date = document.getElementById("date").value;
  if (!date) {
    alert("กรุณาเลือกวันที่");
    return;
  }

  const dayItems = products.map((product) => {
    const delivered = Number(document.getElementById(`delivered-${product.key}`).value);
    const remaining = Number(document.getElementById(`remaining-${product.key}`).value);
    const price = Number(document.getElementById(`price-${product.key}`).value);

    if (delivered < 0 || remaining < 0 || price < 0) {
      throw new Error("จำนวนหรือราคาต้องไม่ติดลบ");
    }

    const sold = Math.max(0, delivered - remaining);
    const revenue = sold * price;

    return {
      date,
      name: product.name,
      delivered,
      remaining,
      sold,
      price,
      revenue,
    };
  });

  items.push(...dayItems);
  saleForm.reset();
  createProductInputs();
  updateDetailTable();
  updateSummaryTable();
});

createProductInputs();
updateSummaryTable();
