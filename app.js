
let products = [];
const list = document.getElementById('results');


function render(items) {
  list.innerHTML = '';
  if (items.length === 0) {
    list.innerHTML = '<li>مفيش نتائج</li>';
    return;
  }
  items.forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${p.trade_name}</strong>
      <div class="sub">${p.generic_name}</div>
      <div class="sub">${p.manufacturer} · ${p.pharmaceutical_form} · ${p.strength}</div>
    `;
    document.getElementById('count').textContent = items.length + ' نتيجة';
    list.appendChild(li);
  });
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