
let products = [];
const list = document.getElementById('results');

function cleanStrength(s) {
  if (!s) return '';
  return s.replace(/(\d+)\.0+\b/g, '$1');
}

function val(v) {
  return (v === null || v === undefined || v === '') ? '—' : v;
}

function render(items) {
  list.innerHTML = '';
  document.getElementById('count').textContent = items.length + ' نتيجة';
  if (items.length === 0) {
    list.innerHTML = '<li>مفيش نتائج</li>';
    return;
  }
  items.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${p.trade_name}</strong>
      <div class="sub">${p.generic_name}</div>
      <div class="sub">${p.manufacturer} · ${p.pharmaceutical_form} · ${cleanStrength(p.strength)}</div>
    `;
    li.onclick = () => showDetails(p);
    list.appendChild(li);
  });
}

function showDetails(p) {
  const box = document.getElementById('details');
  box.innerHTML = `
    <h2>${p.trade_name}</h2>
    <p class="sub">${p.generic_name}</p>
    <ul class="info">
      <li><span>الشركة</span>${p.manufacturer}</li>
      <li><span>الشكل</span>${p.pharmaceutical_form}</li>
      <li><span>التركيز</span>${cleanStrength(p.strength)}</li>
      <li><span>طريقة الإعطاء</span>${val(p.route)}</li>
      <li><span>العبوة</span>${val(p.pack_unit)}</li>
      <li><span>رقم التسجيل</span>${p.registration_number}</li>
      <li><span>الحالة</span>${p.marketing_status}</li>
      <li><span>التخزين</span>${p.storage_conditions}</li>
    </ul>
    <button id="close">إغلاق</button>
  `;
  box.classList.add('show');
  document.getElementById('close').onclick = () => {
    box.innerHTML = '';
    box.classList.remove('show');
  };
}

fetch('drugs.json')
  .then(res => res.json())
  .then(data => {
    products = data.products;
    render(products);
  });

document.getElementById('search').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  render(products.filter(p =>
    p.trade_name.toLowerCase().includes(q) ||
    p.generic_name.toLowerCase().includes(q)
  ));
});