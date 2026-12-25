// clip.js: films the whole story as a square video while it happens, so it's ready to post when the race ends.

const Clip = (() => {
  const S = 720, BAR = 64, KINDS = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  let pen = null, tape = null, parts = [];
  const kind = () => { try { return HTMLCanvasElement.prototype.captureStream && window.MediaRecorder && KINDS.find(k => MediaRecorder.isTypeSupported(k)) || null; } catch { return null; } };

  // The same picture as on the page, cut square, with the address below
  const frame = scene => {
    if (!pen) return;
    Stage.draw(pen, Stage.view(S, S - BAR, scene.cam, { foot: 60, share: .44 }), scene);
    pen.fillStyle = Stage.INK; pen.fillRect(0, S - BAR, S, BAR); Stage.text(pen, 'Leg day', 28, S - 22, 26, { color: '#fff', halo: 0 }); Stage.text(pen, 'abhinavkohar.github.io/leg-day', S - 28, S - 23, 21, { color: '#fff', weight: 500, align: 'right', halo: 0 });
  };
  const drop = () => { const t = tape; pen = tape = null; parts = []; if (t && t.state !== 'inactive') { t.ondataavailable = t.onstop = null; try { t.stop(); } catch { /* already over */ } } };
  const start = scene => {
    drop(); const type = kind(); if (!type) return;
    try {
      const e = document.createElement('canvas'); e.width = e.height = S; pen = e.getContext('2d'); frame(scene);
      tape = new MediaRecorder(e.captureStream(30), { mimeType: type, videoBitsPerSecond: 2500000 }); const mine = parts = []; tape.ondataavailable = d => { if (d.data.size) mine.push(d.data); }; tape.onerror = drop; tape.start();
    } catch { drop(); }
  };
  // Hands over the finished file, or nothing where the browser can't film
  const stop = name => new Promise(done => {
    const t = tape, all = parts; if (!t || t.state === 'inactive') { drop(); done(null); return; }
    t.onstop = () => { const type = t.mimeType.split(';')[0], b = new Blob(all, { type }); done(b.size > 20000 ? new File([b], name + (type.includes('mp4') ? '.mp4' : '.webm'), { type }) : null); };
    pen = tape = null; parts = []; try { t.stop(); } catch { done(null); }
  });
  return { start, frame, stop, drop, get on() { return !!tape; } };
})();
