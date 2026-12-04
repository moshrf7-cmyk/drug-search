// =====================================================
// البحث عن الأدوية المصرية - النسخة الثانية
// بدل ملف drugs.json المحلي، بنستخدم API مجاني على الإنترنت
// =====================================================

// رابط الـ API الأساسي
const API_BASE = "https://eg-drugs-api.mahmoudfalous.workers.dev";

// عدد النتائج في الصفحة الواحدة
const PAGE_SIZE = 10;

// حالة الصفحة الحالية (بنغيرها ونبحث من جديد)
const state = {
  query: "",   // كلمة البحث الحالية
  page: 1,     // رقم الصفحة الحالية
};

// متغير لتخزين الدواء المفتوح في لوحة التفاصيل (نحتاجه لزرار البدائل)
let currentDrug = null;

// ====== عناصر الصفحة ======
const searchInput = document.getElementById("searchInput");
const statusLine = document.getElementById("statusLine");
const resultsDiv = document.getElementById("results");
const paginationDiv = document.getElementById("pagination");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageInfo = document.getElementById("pageInfo");
const detailsPanel = document.getElementById("detailsPanel");
const detailsContent = document.getElementById("detailsContent");
const closeDetails = document.getElementById("closeDetails");

// =====================================================
// دالة مساعدة: تنادي أي رابط في الـ API وترجع البيانات كـ JSON
// لو حصل خطأ (نت قطع أو سيرفر واقع) بترمي خطأ نمسكه في مكان الاستدعاء
// =====================================================
async function apiGet(path) {
  const response = await fetch(API_BASE + path);
  if (!response.ok) {
    throw new Error("السيرفر رد بخطأ: " + response.status);
  }
  return response.json();
}

// =====================================================
// البحث في الأدوية
// بتجيب صفحة واحدة من النتائج وتعرضها
// =====================================================
async function searchDrugs() {
  // لو مفيش كلمة بحث، ننظف الصفحة ونرجع
  if (state.query.trim() === "") {
    resultsDiv.innerHTML = "";
    paginationDiv.classList.add("hidden");
    showStatus("");
    return;
  }

  showStatus("جاري البحث...");

  try {
    // encodeURIComponent بتحول العربي والرموز لصيغة تصلح في الرابط
    const path =
      "/v1/search?q=" + encodeURIComponent(state.query) +
      "&page=" + state.page +
      "&limit=" + PAGE_SIZE;

    const data = await apiGet(path);

    // ممكن المستخدم يكون كتب كلمة جديدة وإحنا بنستنى رد البحث القديم
    // فنتأكد إن الرد ده لسه تبع الكلمة الحالية
    if (data.query !== state.query.trim()) return;

    renderResults(data);
  } catch (error) {
    showStatus("حصلت مشكلة في الاتصال بالسيرفر. تأكد من الإنترنت وحاول تاني.", true);
    resultsDiv.innerHTML = "";
    paginationDiv.classList.add("hidden");
  }
}

// =====================================================
// عرض النتائج على الصفحة
// =====================================================
function renderResults(data) {
  const pagination = data.pagination;
  resultsDiv.innerHTML = "";

  // حالة: مفيش أي نتيجة
  if (pagination.total_results === 0) {
    showStatus("لا توجد نتائج مطابقة لبحثك، جرّب كلمة أخرى.");
    paginationDiv.classList.add("hidden");
    return;
  }

  // نعرض العدد الكلي للنتائج (من الـ API مباشرة)
  showStatus("عدد النتائج المطابقة: " + pagination.total_results + " منتج");

  // نبني كارت لكل دواء
  data.results.forEach(function (drug) {
    const card = document.createElement("div");
    card.className = "result-card";

    const nameEl = document.createElement("div");
    nameEl.className = "drug-name";
    nameEl.textContent = drug.name;

    const arabicEl = document.createElement("div");
    arabicEl.className = "drug-arabic";
    arabicEl.textContent = drug.arabic || "";

    const metaEl = document.createElement("div");
    metaEl.className = "drug-meta";

    const companyEl = document.createElement("span");
    companyEl.className = "company";
    companyEl.textContent = "الشركة: " + (drug.company || "غير معروفة");

    const priceEl = document.createElement("span");
    priceEl.className = "price";
    priceEl.textContent = "السعر: " + formatPrice(drug.price);

    metaEl.appendChild(companyEl);
    metaEl.appendChild(priceEl);

    card.appendChild(nameEl);
    card.appendChild(arabicEl);
    card.appendChild(metaEl);

    // عند الضغط على الكارت نفتح لوحة التفاصيل
    card.addEventListener("click", function () {
      showDetails(drug);
    });

    resultsDiv.appendChild(card);
  });

  // تحديث أزرار الصفحات
  pageInfo.textContent = "صفحة " + pagination.page + " من " + pagination.total_pages;
  prevBtn.disabled = !pagination.has_prev;
  nextBtn.disabled = !pagination.has_next;
  paginationDiv.classList.remove("hidden");
}

// =====================================================
// لوحة التفاصيل: تفاصيل الدواء المختار
// البيانات جاية من نتيجة البحث نفسها، لكن لو حقل ناقص
// (زي الاستخدامات uses) بنجيبه من /v1/drugs/{id}
// =====================================================
async function showDetails(drug) {
  currentDrug = drug;
  detailsPanel.classList.remove("hidden");
  detailsContent.innerHTML = "<p>جاري تحميل التفاصيل...</p>";

  // لو حقل الاستخدامات ناقص من نتيجة البحث، نجيب الدواء كامل بالـ id
  if (!drug.uses) {
    try {
      drug = await apiGet("/v1/drugs/" + drug.id);
      currentDrug = drug;
    } catch (error) {
      detailsContent.innerHTML = "<p>تعذر تحميل التفاصيل، حاول مرة أخرى.</p>";
      return;
    }
  }

  // نبني محتوى اللوحة
  detailsContent.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = drug.name;
  detailsContent.appendChild(title);

  if (drug.arabic) {
    const arabicName = document.createElement("p");
    arabicName.className = "arabic-name";
    arabicName.textContent = drug.arabic;
    detailsContent.appendChild(arabicName);
  }

  addDetailRow("المادة الفعالة", drug.active || "غير مسجلة");
  addDetailRow("الشركة", drug.company || "غير معروفة");

  // السعر الحالي + السعر القديم لو موجود
  let priceText = formatPrice(drug.price);
  if (drug.oldprice && drug.oldprice !== "") {
    priceText += " (السعر القديم: " + formatPrice(drug.oldprice) + ")";
  }
  addDetailRow("السعر", priceText);

  addDetailRow("الباركود", drug.barcode || "غير مسجل");

  // التصنيف: الـ API بيرجعه في حقل اسمه description (مثال: antipyretic.analgesic)
  addDetailRow("التصنيف", drug.description || "غير مسجل");

  // الاستخدامات بالعربي
  if (drug.uses) {
    const usesTitle = document.createElement("div");
    usesTitle.className = "detail-row";
    const usesLabel = document.createElement("span");
    usesLabel.className = "label";
    usesLabel.textContent = "الاستخدامات";
    usesTitle.appendChild(usesLabel);
    detailsContent.appendChild(usesTitle);

    const usesText = document.createElement("p");
    usesText.className = "uses-text";
    usesText.textContent = drug.uses;
    detailsContent.appendChild(usesText);
  }

  // زرار البدائل
  const altBtn = document.createElement("button");
  altBtn.className = "alternatives-btn";
  altBtn.type = "button";
  altBtn.textContent = "🔁 بدائل بنفس المادة الفعالة";
  altBtn.addEventListener("click", showAlternatives);
  detailsContent.appendChild(altBtn);

  // حاوية لنتائج البدائل (فاضية لحد ما نضغط الزرار)
  const altList = document.createElement("div");
  altList.className = "alternatives-list";
  altList.id = "alternativesList";
  detailsContent.appendChild(altList);

  // ننزل بالشاشة للوحة
  detailsPanel.scrollIntoView({ behavior: "smooth" });
}

// دالة صغيرة بتضيف سطر "عنوان: قيمة" للوحة التفاصيل
function addDetailRow(label, value) {
  const row = document.createElement("div");
  row.className = "detail-row";

  const labelEl = document.createElement("span");
  labelEl.className = "label";
  labelEl.textContent = label;

  const valueEl = document.createElement("span");
  valueEl.textContent = value;

  row.appendChild(labelEl);
  row.appendChild(valueEl);
  detailsContent.appendChild(row);
}

// =====================================================
// البدائل: منتجات تانية بنفس المادة الفعالة، مرتبة من الأرخص
//
// الطريقة: الـ API مفيهوش بحث مخصص بالمادة الفعالة، فبنبحث
// بنص المادة نفسها، وبعدين نفلتر النتائج وناخد بس اللي حقل
// active فيها مطابق تماما، وبعدها نرتب بالسعر.
// =====================================================
async function showAlternatives() {
  const altList = document.getElementById("alternativesList");
  if (!currentDrug) return;

  // لو مفيش مادة فعالة مسجلة، مفيش بدائل
  if (!currentDrug.active) {
    altList.innerHTML = "<p>لا توجد مادة فعالة مسجلة لهذا المنتج.</p>";
    return;
  }

  altList.innerHTML = "<p>جاري البحث عن البدائل...</p>";

  try {
    const activeLower = currentDrug.active.toLowerCase();
    let alternatives = [];

    // الـ API بيعمل بحث نصي عام، فنتيجة البحث باسم المادة بترجع
    // نتائج كتير (منها تركيبات فيها المادة مع مواد تانية).
    // عشان كده بنجيب لحد 3 صفحات (300 نتيجة) ونفلتر بنفسنا.
    for (let page = 1; page <= 3; page++) {
      const path =
        "/v1/search?q=" + encodeURIComponent(currentDrug.active) +
        "&page=" + page + "&limit=100";
      const data = await apiGet(path);

      // نفلتر: نفس المادة الفعالة بالظبط، ونشيل المنتج الحالي نفسه
      data.results.forEach(function (item) {
        if (
          item.active &&
          item.active.toLowerCase() === activeLower &&
          item.id !== currentDrug.id
        ) {
          alternatives.push(item);
        }
      });

      // لو مفيش صفحة تالية نوقف
      if (!data.pagination.has_next) break;
    }

    // نرتب من الأرخص للأغلى (السعر جاي كنص فنحوله لرقم)
    alternatives.sort(function (a, b) {
      return parseFloat(a.price || "999999") - parseFloat(b.price || "999999");
    });

    // عرض النتيجة
    altList.innerHTML = "";

    if (alternatives.length === 0) {
      altList.innerHTML = "<p>لا توجد بدائل بنفس المادة الفعالة.</p>";
      return;
    }

    const heading = document.createElement("h3");
    heading.textContent = "نفس المادة الفعالة (" + alternatives.length + " منتج) - مرتبة من الأرخص. التركيز والشكل ممكن يختلفوا، اسأل الصيدلي قبل ما تبدّل:";
    altList.appendChild(heading);

    alternatives.forEach(function (alt) {
      const item = document.createElement("div");
      item.className = "alt-item";

      const nameEl = document.createElement("span");
      nameEl.textContent = (alt.arabic || alt.name) + " - " + (alt.company || "");

      const priceEl = document.createElement("span");
      priceEl.className = "alt-price";
      priceEl.textContent = formatPrice(alt.price);

      item.appendChild(nameEl);
      item.appendChild(priceEl);
      altList.appendChild(item);
    });
  } catch (error) {
    altList.innerHTML = "<p>تعذر تحميل البدائل، حاول مرة أخرى.</p>";
  }
}

// =====================================================
// دوال مساعدة
// =====================================================

// تنسيق السعر: نضيف "جنيه" بعده، ولو فاضي نكتب غير مسجل
function formatPrice(price) {
  if (price === undefined || price === null || price === "") {
    return "غير مسجل";
  }
  return price + " جنيه";
}

// عرض رسالة في سطر الحالة (error = true بتخليها حمرا)
function showStatus(message, isError) {
  statusLine.textContent = message;
  statusLine.className = isError ? "status-line error" : "status-line";
}

// =====================================================
// التأخير (Debounce):
// الـ API عليه حد 60 طلب في الدقيقة، فمينفعش نبحث مع كل حرف.
// بنستنى 500 ميلي ثانية بعد ما المستخدم يوقف كتابة، وبعدين نبحث.
// =====================================================
let debounceTimer = null;

searchInput.addEventListener("input", function () {
  // نلغي أي عداد قديم
  clearTimeout(debounceTimer);

  // نبدأ عداد جديد
  debounceTimer = setTimeout(function () {
    state.query = searchInput.value.trim();
    state.page = 1; // كل بحث جديد يبدأ من الصفحة الأولى
    searchDrugs();
  }, 500);
});

// أزرار الصفحات
prevBtn.addEventListener("click", function () {
  if (state.page > 1) {
    state.page = state.page - 1;
    searchDrugs();
  }
});

nextBtn.addEventListener("click", function () {
  state.page = state.page + 1;
  searchDrugs();
});

// زرار إغلاق لوحة التفاصيل
closeDetails.addEventListener("click", function () {
  detailsPanel.classList.add("hidden");
  currentDrug = null;
});
