/* Efek 8-bit dibuat di browser dengan Web Audio, tanpa berkas atau koneksi audio. */
(() => {
  'use strict';

  // Setiap nada: [jeda dalam detik, frekuensi dalam Hz, lama, bentuk gelombang].
  const MELODI = {
    tambah: [
      [0, 587, 0.075],
      [0.052, 880, 0.13],
    ],
    selesai: [
      [0, 523, 0.09, 'square'],
      [0.07, 659, 0.09],
      [0.136, 1047, 0.17],
    ],
    semua: [
      [0, 659, 0.12],
      [0.09, 784, 0.12],
      [0.18, 1047, 0.16, 'square'],
      [0.31, 1319, 0.23],
    ],
    level: [
      [0, 523, 0.1],
      [0.074, 659, 0.1],
      [0.148, 784, 0.11],
      [0.234, 1047, 0.12],
      [0.325, 1319, 0.26, 'square'],
    ],
    hapus: [
      [0, 440, 0.07],
      [0.06, 294, 0.11],
    ],
    kembali: [
      [0, 587, 0.075],
      [0.057, 440, 0.11],
    ],
    masuk: [
      [0, 440, 0.1],
      [0.075, 659, 0.1],
      [0.16, 880, 0.18],
    ],
    gagal: [
      [0, 330, 0.075],
      [0.083, 262, 0.13],
    ],
    simpan: [
      [0, 660, 0.085],
      [0.072, 880, 0.14],
    ],
    tes: [
      [0, 784, 0.085],
      [0.09, 1047, 0.14],
    ],
  };

  const WebAudio = window.AudioContext || window.webkitAudioContext;
  const sedangBunyi = new Set();
  let konteks;
  let giliran = 0;

  // Dipanggil dari interaksi pengguna agar browser mengizinkan audio.
  async function siapkan() {
    if (!WebAudio) return null;
    try {
      konteks ??= new WebAudio();
      if (konteks.state !== 'running') await konteks.resume();
      return konteks;
    } catch {
      return null;
    }
  }

  function redam() {
    if (!konteks) return;
    const waktu = konteks.currentTime;
    for (const { osilator, amplop } of sedangBunyi) {
      amplop.gain.cancelScheduledValues(waktu);
      amplop.gain.setTargetAtTime(0, waktu, 0.005);
      osilator.stop(waktu + 0.025);
    }
    sedangBunyi.clear();
  }

  function hentikan() {
    giliran++;
    redam();
  }

  async function putar(nama, volume) {
    const not = MELODI[nama];
    if (!not || volume <= 0) return;
    const nomor = ++giliran;
    const audio = await siapkan();
    if (!audio || audio.state !== 'running' || nomor !== giliran) return;
    redam();
    const awal = audio.currentTime + 0.012;
    const kuat = Math.pow(Math.min(volume, 100) / 100, 1.5) * 0.22;

    for (const [jeda, hz, durasi, tipe = 'triangle'] of not) {
      const mulai = awal + jeda;
      const akhir = mulai + durasi;
      const osilator = audio.createOscillator();
      const amplop = audio.createGain();
      osilator.type = tipe;
      osilator.frequency.value = hz;
      amplop.gain.value = 0.0001;
      amplop.gain.setValueAtTime(0.0001, mulai);
      amplop.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, kuat * (tipe === 'square' ? 0.67 : 1)),
        mulai + 0.01,
      );
      amplop.gain.exponentialRampToValueAtTime(0.0001, akhir);
      osilator.connect(amplop).connect(audio.destination);
      const nada = { osilator, amplop };
      sedangBunyi.add(nada);
      osilator.onended = () => {
        sedangBunyi.delete(nada);
        osilator.disconnect();
        amplop.disconnect();
      };
      osilator.start(mulai);
      osilator.stop(akhir + 0.006);
    }
  }

  window.SuaraAwan = Object.freeze({ tersedia: Boolean(WebAudio), siapkan, putar, hentikan });
})();
