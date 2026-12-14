export function splitText(text, limit) {
  if (!Number.isInteger(limit) || limit < 2) throw new RangeError('Geçersiz bölüm boyutu');
  const parts = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + limit, text.length);
    if (end < text.length) {
      const tail = text.slice(start + Math.floor(limit * 0.7), end);
      for (const sep of ['\n\n', '\n', ' ']) {
        const pos = tail.lastIndexOf(sep);
        if (pos >= 0) {
          end -= tail.length - pos - sep.length;
          break;
        }
      }
      if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--;
    }
    parts.push(text.slice(start, end));
    start = end;
  }
  return parts;
}

if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id);
  const input = get('source'), limit = get('limit'), part = get('part'), preview = get('preview');
  const fmt = n => n.toLocaleString('tr-TR');
  let parts = [];
  function show() {
    preview.value = parts[part.selectedIndex] || '';
    get('status').textContent = fmt(input.value.length) + ' karakter · ' + parts.length + ' bölüm';
  }
  function update() {
    parts = splitText(input.value, Number(limit.value));
    get('result').hidden = !parts.length;
    part.replaceChildren(...parts.map((p, i) => new Option((i + 1) + '. bölüm · ' + fmt(p.length) + ' karakter', i)));
    show();
  }
  input.oninput = limit.onchange = update;
  part.onchange = show;
  get('clear').onclick = () => { input.value = ''; update(); input.focus(); };
  get('demo').onclick = () => {
    if (input.value && !confirm('Mevcut metnin yerine örnek yüklensin mi?')) return;
    input.value = Array.from({ length: 15 }, (_, i) =>
      (i + 1) + '. hafta — Ekip yeni çizimleri inceledi. Deneme baskısının cuma günü yapılması önerildi.').join('\n\n');
    limit.value = '1000';
    update();
  };
  get('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
      get('status').textContent = 'Seçili bölüm kopyalandı.';
    } catch {
      preview.focus();
      preview.select();
      get('status').textContent = 'Metin seçildi. Cihazının kopyalama komutunu kullan.';
    }
  };
  get('download').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([preview.value], { type: 'text/plain;charset=utf-8' }));
    link.download = 'glassly-' + String(part.selectedIndex + 1).padStart(3, '0') + '.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  update();
}
