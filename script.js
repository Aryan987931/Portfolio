/* Portfolio app: data is saved in this browser (localStorage). */
const KEY = 'portfolio-data-v1';
const SECTIONS = {
  achievements: { title: 'Achievements & certificates', sub: 'Awards, certificates and milestones.', add: 'Add achievement',
    f: { title: 'Title', org: 'Issued by', date: 'Date', desc: 'Details' } },
  experience: { title: 'Experience', sub: 'Jobs, internships and volunteering.', add: 'Add experience',
    f: { title: 'Role', org: 'Company', date: 'Period (e.g. 2022 – 2024)', desc: 'What you did' } },
  education: { title: 'Qualifications', sub: 'What you study or have studied.', add: 'Add qualification',
    f: { title: 'Course or degree', org: 'School or university', date: 'Years', desc: 'Status or details' } },
  projects: { title: 'Projects', sub: 'Things you have built or worked on.', add: 'Add project',
    f: { title: 'Project name', org: 'Your role or tech used', date: 'Date', desc: 'Description' } }
};
const PROFILE_FIELDS = [
  ['name', 'Full name'], ['headline', 'Headline (e.g. Web developer)'], ['about', 'About me', 'area'],
  ['email', 'Email'], ['phone', 'Phone'], ['location', 'Location'], ['link', 'Website or LinkedIn link'],
  ['looking', 'What I am looking for', 'area']
];

let data = { profile: {}, items: { achievements: [], experience: [], education: [], projects: [] } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) data = { ...data, ...s, items: { ...data.items, ...s.items } }; } catch (e) {}
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert('Could not save: browser storage is full. Try smaller images or delete some entries.'); }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);

/* ---------- image compression ---------- */
function readImage(file, max = 900) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', .78));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- generic form dialog ---------- */
const dlg = $('#dlg'); let onSave = null; let imgData = '';
function openForm(title, fields, values, cb) {
  $('#dlgTitle').textContent = title;
  imgData = values.img || '';
  $('#dlgFields').innerHTML = fields.map(([k, label, type]) => `
    <label for="f_${k}">${esc(label)}</label>
    ${type === 'area' ? `<textarea id="f_${k}" name="${k}">${esc(values[k])}</textarea>`
      : `<input id="f_${k}" name="${k}" value="${esc(values[k])}">`}`).join('') + `
    <label for="f_img">Image (optional)</label>
    <input id="f_img" type="file" accept="image/*">
    <img class="prev" id="prev" alt="Preview" ${imgData ? `src="${imgData}"` : 'hidden'}>`;
  $('#f_img').onchange = async e => {
    if (!e.target.files[0]) return;
    imgData = await readImage(e.target.files[0]);
    $('#prev').src = imgData; $('#prev').hidden = false;
  };
  onSave = cb; dlg.showModal();
}
$('#dlgCancel').onclick = () => dlg.close();
$('#frm').onsubmit = e => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(e.target).entries());
  delete v.f_img; v.img = imgData;
  onSave(v); dlg.close();
};

/* ---------- list sections ---------- */
function renderSection(key) {
  const cfg = SECTIONS[key], el = $(`#${key}`), list = data.items[key];
  el.innerHTML = `
    <div class="head"><div><h2>${cfg.title}</h2><p class="sub">${cfg.sub}</p></div>
    <button class="btn" data-add="${key}">${cfg.add}</button></div>
    ${list.length ? `<div class="grid">${list.map((it, i) => `
      <article class="card">
        ${it.img ? `<img src="${it.img}" alt="" loading="lazy">` : ''}
        <div class="body"><h3>${esc(it.title)}</h3>
          <div class="meta">${esc([it.org, it.date].filter(Boolean).join(' · '))}</div>
          <p>${esc(it.desc)}</p></div>
        <div class="acts"><button data-edit="${key}:${i}">Update</button><button data-del="${key}:${i}">Delete</button></div>
      </article>`).join('')}</div>`
    : `<div class="empty">Nothing here yet. Select “${cfg.add}” to create your first entry.</div>`}`;
}
const fieldsOf = key => Object.entries(SECTIONS[key].f).map(([k, l]) => [k, l, k === 'desc' ? 'area' : '']);
document.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.add) openForm(SECTIONS[t.dataset.add].add, fieldsOf(t.dataset.add), {}, v => {
    data.items[t.dataset.add].unshift(v); save(); renderSection(t.dataset.add); });
  if (t.dataset.edit) { const [k, i] = t.dataset.edit.split(':');
    openForm('Update entry', fieldsOf(k), data.items[k][i], v => { data.items[k][i] = v; save(); renderSection(k); }); }
  if (t.dataset.del) { const [k, i] = t.dataset.del.split(':');
    if (confirm('Delete this entry?')) { data.items[k].splice(i, 1); save(); renderSection(k); } }
});

/* ---------- dashboard / profile ---------- */
function renderProfile() {
  const p = data.profile;
  const link = p.link ? `<a href="${esc(/^https?:/.test(p.link) ? p.link : 'https://' + p.link)}" target="_blank" rel="noopener">${esc(p.link)}</a>` : '';
  const rows = [['About', esc(p.about)], ['Email', p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''],
    ['Phone', p.phone ? `<a href="tel:${esc(p.phone)}">${esc(p.phone)}</a>` : ''], ['Location', esc(p.location)],
    ['Link', link], ['Looking for', esc(p.looking)]].filter(r => r[1]);
  $('#profileBox').innerHTML = `
    ${p.img ? `<img class="photo" src="${p.img}" alt="Profile photo">` : `<div class="photo"></div>`}
    <div><h3>${esc(p.name) || 'Your name'}</h3>
    ${rows.length ? `<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`
      : `<p class="sub">Select “Update details” to add your name, contact info and what you’re looking for.</p>`}</div>`;
  $('#heroName').textContent = p.name || 'Your name';
  $('#heroHeadline').textContent = p.headline || 'Add your headline in the Dashboard section.';
  $('#navName').textContent = p.name || 'Portfolio';
  document.title = p.name ? `${p.name} | Portfolio` : 'My Portfolio';
}
$('#editProfile').onclick = () => openForm('Update your details', PROFILE_FIELDS, data.profile, v => {
  data.profile = v; save(); renderProfile(); });

Object.keys(SECTIONS).forEach(renderSection); renderProfile();

/* ---------- 3D element: follows the mouse, moves and spins with scroll ---------- */
(function () {
  if (!window.THREE) return;
  const canvas = $('#bg3d');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 100); cam.position.z = 6;
  const group = new THREE.Group(); scene.add(group);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.1, .34, 140, 18),
    new THREE.MeshBasicMaterial({ color: 0x5b8cff, wireframe: true, transparent: true, opacity: .75 }));
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1),
    new THREE.MeshBasicMaterial({ color: 0xffb547, wireframe: true }));
  group.add(knot, core);
  let mx = 0, my = 0, sy = 0, cx = 0, cy = 0, cs = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const point = (x, y) => { mx = x / innerWidth * 2 - 1; my = y / innerHeight * 2 - 1; };
  addEventListener('mousemove', e => point(e.clientX, e.clientY));
  addEventListener('touchmove', e => point(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    canvas.style.opacity = w < 700 ? .45 : 1;
  }
  addEventListener('resize', size); size();
  function loop() {
    const max = Math.max(1, document.body.scrollHeight - innerHeight);
    sy = scrollY / max;
    cx += (mx - cx) * .06; cy += (my - cy) * .06; cs += (sy - cs) * .08;
    const wide = innerWidth > 700;
    group.position.x = (wide ? 2.2 : 0) + cx * 1.2;
    group.position.y = -cy * .8 + Math.sin(cs * Math.PI * 2) * 1.2;   // floats up and down with scroll
    group.rotation.x = cs * 12 + cy * .8;
    group.rotation.y = cs * 9 + cx * .8 + (reduce ? 0 : performance.now() * .0003);
    group.scale.setScalar(wide ? 1 : .8);
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  }
  loop();
})();
