// 食物碳足跡計算器 — 純 JavaScript，無後端、無外部套件
// 計算公式：碳足跡（kg CO2e）= 份量（g）/ 1000 × 係數（kg CO2e / 每公斤）
// 範例驗算：白飯 200g × 1.5 / 1000 = 0.30；牛肉 100g × 28.0 / 1000 = 2.80；合計 3.10 kg CO2e
"use strict";

// 碳排放係數表（kg CO2e / 每公斤食物）
// 來源：Poore & Nemecek（2018）《Science》、Our World in Data 公開資料整理的常用估算值。
// 注意：不同文獻的系統邊界不同，牛肉等數值會有範圍差異；本計算器採一組固定、可驗算的係數。
const FOODS = [
  { id: "rice",      name: "白飯（熟飯）", factor: 1.5,  example: 200 },
  { id: "beef",      name: "牛肉",         factor: 28.0, example: 100 },
  { id: "pork",      name: "豬肉",         factor: 12.1, example: 0 },
  { id: "chicken",   name: "雞肉",         factor: 6.9,  example: 0 },
  { id: "egg",       name: "雞蛋",         factor: 4.8,  example: 0 },
  { id: "milk",      name: "牛奶",         factor: 3.2,  example: 0 },
  { id: "tofu",      name: "豆腐",         factor: 2.0,  example: 0 },
  { id: "vegetable", name: "蔬菜",         factor: 0.9,  example: 0 },
  { id: "fruit",     name: "水果",         factor: 0.9,  example: 0 },
];

// 換算常數（估算值，僅供直觀理解）
// 機車：每公里約排放 50 g CO2e；一棵樹：每年約吸收 21 kg CO2e。
const SCOOTER_G_PER_KM = 50;
const TREE_KG_PER_YEAR = 21;
// 長條圖滿格對照：5 kg CO2e 為 100%（約一餐偏高的量），超過則顯示滿格。
const BAR_MAX_KG = 5;

// 依係數表動態產生輸入列，避免 HTML 與 JS 的食物清單不一致。
function buildRows() {
  const tbody = document.getElementById("food-rows");
  FOODS.forEach((food) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.textContent = food.name;
    const hint = document.createElement("span");
    hint.className = "factor-hint";
    hint.textContent = `係數 ${food.factor} kg/kg`;
    nameTd.appendChild(hint);

    const inputTd = document.createElement("td");
    const input = document.createElement("input");
    input.type = "number";
    input.id = `input-${food.id}`;
    input.min = "0";
    input.max = "5000";
    input.step = "10";
    input.value = "0";
    input.inputMode = "decimal";
    input.setAttribute("aria-label", `${food.name}份量（公克）`);
    // 輸入有任何變動就即時重算。
    input.addEventListener("input", calculate);
    inputTd.appendChild(input);

    const resultTd = document.createElement("td");
    resultTd.className = "item-result";
    resultTd.id = `result-${food.id}`;
    resultTd.textContent = "0.00 kg";

    tr.append(nameTd, inputTd, resultTd);
    tbody.appendChild(tr);
  });
}

// 讀取某食物的輸入公克數：空值、負數、非數字一律視為 0；超過 5000 g 以 5000 g 計。
function readGrams(foodId) {
  const input = document.getElementById(`input-${foodId}`);
  const value = parseFloat(input.value);
  if (Number.isNaN(value) || value < 0) return 0;
  return Math.min(value, 5000);
}

// 核心計算：每項 = 公克 / 1000 × 係數；總計為各項相加（四捨五入只在顯示時做）。
function calculate() {
  let total = 0;
  const items = [];

  FOODS.forEach((food) => {
    const grams = readGrams(food.id);
    const co2e = (grams / 1000) * food.factor;
    total += co2e;
    document.getElementById(`result-${food.id}`).textContent = `${co2e.toFixed(2)} kg`;
    if (grams > 0) items.push({ name: food.name, grams, co2e });
  });

  document.getElementById("total").textContent = total.toFixed(2);

  // 長條圖與文字評語（門檻僅供參考，非健康或環保建議）。
  const pct = Math.min((total / BAR_MAX_KG) * 100, 100);
  document.getElementById("bar-fill").style.width = `${pct}%`;
  const label = document.getElementById("bar-label");
  if (total === 0) {
    label.textContent = "尚未輸入任何食物。";
  } else if (total < 1) {
    label.textContent = "這一餐的碳足跡偏低，以植物性食物為主。";
  } else if (total < 3) {
    label.textContent = "這一餐的碳足跡屬於一般範圍。";
  } else {
    label.textContent = "這一餐的碳足跡偏高，主要來自肉類；減少紅肉份量可明顯降低。";
  }

  // 等效換算：機車公里數、樹木吸收天數。
  document.getElementById("eq-scooter").textContent =
    Math.round((total * 1000) / SCOOTER_G_PER_KM).toLocaleString("zh-Hant");
  document.getElementById("eq-tree").textContent =
    Math.round((total / TREE_KG_PER_YEAR) * 365).toLocaleString("zh-Hant");

  // 明細：只列出有輸入的食物，依碳足跡由高到低排序。
  const breakdown = document.getElementById("breakdown");
  breakdown.innerHTML = "";
  items
    .sort((a, b) => b.co2e - a.co2e)
    .forEach((item) => {
      const row = document.createElement("div");
      row.className = "row";
      const left = document.createElement("span");
      left.textContent = `${item.name} ${item.grams} g`;
      const right = document.createElement("span");
      right.textContent = `${item.co2e.toFixed(2)} kg CO₂e`;
      row.append(left, right);
      breakdown.appendChild(row);
    });
}

// 「載入這個範例」：白飯 200 g + 牛肉 100 g，總計應為 3.10 kg CO2e。
function loadExample() {
  FOODS.forEach((food) => {
    document.getElementById(`input-${food.id}`).value = String(food.example || 0);
  });
  calculate();
  document.getElementById("copy-msg").textContent = "";
}

// 「全部歸零」：所有輸入回到 0。
function resetAll() {
  FOODS.forEach((food) => {
    document.getElementById(`input-${food.id}`).value = "0";
  });
  calculate();
  document.getElementById("copy-msg").textContent = "";
}

// 「複製結果摘要」：把總計與明細組成純文字，複製到剪貼簿。
async function copyResult() {
  const total = document.getElementById("total").textContent;
  const lines = [`這一餐的碳足跡：${total} kg CO₂e`];
  document.querySelectorAll("#breakdown .row").forEach((row) => {
    lines.push(row.textContent.trim());
  });
  lines.push("（食物碳足跡計算器，係數為常用估算值）");
  const msg = document.getElementById("copy-msg");
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    msg.textContent = "已複製結果摘要。";
  } catch (e) {
    // file:// 開啟時部分瀏覽器不允許剪貼簿 API，改為提示手動複製。
    msg.textContent = "瀏覽器不允許自動複製，請手動選取結果複製。";
  }
}

document.getElementById("load-example").addEventListener("click", loadExample);
document.getElementById("reset-all").addEventListener("click", resetAll);
document.getElementById("copy-result").addEventListener("click", copyResult);

buildRows();
calculate();
