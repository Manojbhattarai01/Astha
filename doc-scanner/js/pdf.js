/*
 * Minimal PDF writer: one JPEG image per page (DCTDecode), no dependencies.
 */
(function (S) {
  'use strict';

  const PAGE_SIZES = {
    a4: [595.28, 841.89],
    letter: [612, 792],
  };

  /**
   * @param {{jpeg: Uint8Array, width: number, height: number}[]} images
   * @param {'auto'|'a4'|'letter'} size
   * @returns {Blob}
   */
  function makePdf(images, size) {
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [];
    let pos = 0;
    const push = data => {
      const bytes = typeof data === 'string' ? enc.encode(data) : data;
      chunks.push(bytes);
      pos += bytes.length;
    };
    const f = n => (Math.round(n * 100) / 100).toString();

    push('%PDF-1.4\n');
    push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker

    const n = images.length;
    const pageObj = i => 3 + i * 3;
    const totalObjs = 2 + n * 3;

    offsets[1] = pos;
    push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offsets[2] = pos;
    const kids = images.map((_, i) => `${pageObj(i)} 0 R`).join(' ');
    push(`2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${n} >>\nendobj\n`);

    images.forEach((img, i) => {
      let pw, ph;
      if (size === 'a4' || size === 'letter') {
        [pw, ph] = PAGE_SIZES[size];
        if (img.width > img.height) [pw, ph] = [ph, pw];
      } else {
        const s = 841.89 / Math.max(img.width, img.height);
        pw = img.width * s; ph = img.height * s;
      }
      const s = Math.min(pw / img.width, ph / img.height);
      const dw = img.width * s, dh = img.height * s;
      const dx = (pw - dw) / 2, dy = (ph - dh) / 2;

      const p = pageObj(i), c = p + 1, im = p + 2;
      offsets[p] = pos;
      push(`${p} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(pw)} ${f(ph)}] ` +
        `/Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${c} 0 R >>\nendobj\n`);

      const content = `q ${f(dw)} 0 0 ${f(dh)} ${f(dx)} ${f(dy)} cm /Im0 Do Q`;
      offsets[c] = pos;
      push(`${c} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);

      offsets[im] = pos;
      push(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.length} >>\nstream\n`);
      push(img.jpeg);
      push('\nendstream\nendobj\n');
    });

    const xref = pos;
    let table = `xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`;
    for (let k = 1; k <= totalObjs; k++) table += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
    push(table);
    push(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  S.makePdf = makePdf;
})(window.Scanner = window.Scanner || {});
