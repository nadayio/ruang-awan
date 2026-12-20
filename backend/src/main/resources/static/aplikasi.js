(() => {
  'use strict';

  const id = (nama) => document.getElementById(nama);
  const semua = (selektor, induk = document) => [...induk.querySelectorAll(selektor)];
  const api = window.ApiAwan;
  const audio = window.SuaraAwan;
  const BAWAAN_SUARA = { aktif: true, volume: 55 };
  const KATEGORI = ['Kuliah', 'Organisasi', 'Pribadi'];
  const TEMA = ['peach', 'mint', 'lavender', 'malam'];
  const LEVEL = [
    'Kucing Awan Bayi',
    'Kucing Awan Cilik',
    'Kucing Awan Rajin',
    'Kucing Awan Jago',
    'Kucing Awan Legend',
  ];
  const TUGAS_PER_LEVEL = 3;
  const HARI_MS = 86_400_000;
  const formatPanjang = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const formatPendek = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
  const formatHari = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });
  const diBingkai = window.top !== window;
  const akunDidukung = /^https?:$/.test(location.protocol) && window.origin !== 'null';
  const data = {
    akun: null,
    demo: false,
    tabAkun: 'masuk',
    tab: 'tugas',
    sibuk: false,
    sambutan: '',
    jendela: 'buka',
    suaraTamu: { ...BAWAAN_SUARA },
    suntingProfil: null,
    suntingTugas: null,
  };
  let timerSambutan, timerNotifikasi;
  let versiData = 0,
    urutanDemo = 0;
  let mengambilSesi = false,
    terakhirCekSesi = -Infinity;

  // Pakai tanggal kalender setempat, bukan selisih jam (aman saat melewati tengah malam).
  function tanggalISO(tanggal = new Date()) {
    return [tanggal.getFullYear(), tanggal.getMonth() + 1, tanggal.getDate()]
      .map((bagian) => String(bagian).padStart(2, '0'))
      .join('-');
  }

  function nomorHari(iso) {
    const [tahun, bulan, hari] = iso.split('-').map(Number);
    return Date.UTC(tahun, bulan - 1, hari) / HARI_MS;
  }

  function selisihHari(tenggat, hariIni) {
    return nomorHari(tenggat) - nomorHari(hariIni);
  }

  const terlewat = (tugas, hariIni) =>
    !tugas.selesai && tugas.tenggat && selisihHari(tugas.tenggat, hariIni) < 0;
  const bagiPersen = (bagian, total) => (total ? Math.round((bagian / total) * 100) : 0);
  const indexLevel = (jumlah) => Math.min(LEVEL.length - 1, Math.floor(jumlah / TUGAS_PER_LEVEL));

  function ringkasan(tugas, hariIni) {
    const selesai = tugas.filter((item) => item.selesai).length;
    return {
      total: tugas.length,
      selesai,
      belum: tugas.length - selesai,
      terlewat: tugas.filter((item) => terlewat(item, hariIni)).length,
      persen: bagiPersen(selesai, tugas.length),
    };
  }

  function meter(nama, persen) {
    const palang = id(nama);
    palang.setAttribute('aria-valuenow', persen);
    palang.firstElementChild.style.width = `${persen}%`;
  }

  function maskot(nama, ekspresi, pesan) {
    id(`maskot-${nama}`).dataset.ekspresi = ekspresi;
    id(`pesan-maskot-${nama}`).textContent = pesan;
  }

  function notifikasi(judul, teks = '') {
    clearTimeout(timerNotifikasi);
    id('judul-notifikasi').textContent = judul;
    id('teks-notifikasi').textContent = teks;
    id('teks-notifikasi').hidden = !teks;
    id('notifikasi').hidden = false;
    timerNotifikasi = setTimeout(() => {
      id('notifikasi').hidden = true;
    }, 4200);
  }

  // Preferensi suara disimpan per akun. Sebelum masuk, pakai preferensi tamu sementara.
  function setelanSuara() {
    const opsi = data.akun ? data.akun.suara : data.suaraTamu;
    const volume = Number.isFinite(opsi?.volume)
      ? Math.min(100, Math.max(0, opsi.volume))
      : BAWAAN_SUARA.volume;
    return { aktif: opsi?.aktif !== false, volume };
  }

  function bunyi(nama) {
    const { aktif, volume } = setelanSuara();
    if (aktif && volume) audio.putar(nama, volume).catch(() => {});
  }

  function tampilVolume(volume) {
    id('angka-volume').value = `${volume}%`;
    id('volume-suara').style.setProperty('--isi-volume', `${volume}%`);
  }

  function renderSuara() {
    const { aktif, volume } = setelanSuara();
    const menyala = audio.tersedia && aktif && volume > 0;
    const tombol = id('alih-suara');
    tombol.disabled = !audio.tersedia;
    tombol.setAttribute('aria-pressed', menyala);
    tombol.title = !audio.tersedia
      ? 'Suara tidak didukung browser ini'
      : menyala
        ? 'Bisukan suara'
        : 'Nyalakan suara';
    tombol.querySelector('use').setAttribute('href', menyala ? '#i-suara' : '#i-bisu');
    id('kartu-suara').hidden = !audio.tersedia;
    id('volume-suara').value = volume;
    tampilVolume(volume);
    id('tes-suara').disabled = !menyala;
    id('status-suara').textContent = menyala
      ? 'Bisukan kapan saja lewat ikon speaker di pojok atas.'
      : 'Suara sedang bisu. Klik ikon speaker di pojok atas untuk menyalakannya.';
    if (!menyala) audio.hentikan();
  }

  async function ubahSuara(baru, kendali) {
    if (data.akun) {
      if (!(await simpanPreferensi({ suara: baru }, kendali))) return false;
    } else data.suaraTamu = baru;
    renderSuara();
    return true;
  }

  // Tab dapat dipilih lewat klik atau tombol panah, Home, dan End.
  function aturTab(tombol, aktif) {
    tombol.forEach((tab) => {
      const dipilih = tab === aktif;
      tab.setAttribute('aria-selected', dipilih);
      tab.tabIndex = dipilih ? 0 : -1;
      id(tab.getAttribute('aria-controls')).hidden = !dipilih;
    });
  }

  function pasangTab(tombol, pilih) {
    tombol.forEach((tab, index) => {
      tab.addEventListener('click', () => pilih(tab));
      tab.addEventListener('keydown', (acara) => {
        let berikutnya;
        if (acara.key === 'ArrowRight') berikutnya = (index + 1) % tombol.length;
        else if (acara.key === 'ArrowLeft') berikutnya = (index + tombol.length - 1) % tombol.length;
        else if (acara.key === 'Home') berikutnya = 0;
        else if (acara.key === 'End') berikutnya = tombol.length - 1;
        else return;
        acara.preventDefault();
        pilih(tombol[berikutnya]);
        tombol[berikutnya].focus();
      });
    });
  }

  function bersihkanGalat(form) {
    const galat = form.querySelector('.pesan-gagal');
    galat.hidden = true;
    galat.textContent = '';
    semua('[aria-invalid="true"]', form).forEach((kolom) => {
      kolom.removeAttribute('aria-invalid');
      const deskripsi = (kolom.getAttribute('aria-describedby') || '')
        .split(' ')
        .filter((nama) => nama && nama !== galat.id);
      if (deskripsi.length) kolom.setAttribute('aria-describedby', deskripsi.join(' '));
      else kolom.removeAttribute('aria-describedby');
    });
  }

  function tampilGalat(form, pesan, kolom) {
    const galat = form.querySelector('.pesan-gagal');
    galat.hidden = false;
    galat.textContent = pesan;
    if (kolom) {
      const deskripsi = kolom.getAttribute('aria-describedby');
      kolom.setAttribute('aria-invalid', 'true');
      kolom.setAttribute('aria-describedby', deskripsi ? `${deskripsi} ${galat.id}` : galat.id);
      kolom.focus();
    }
  }

  const tombolAkun = semua('[data-tab-akun]');
  const tombolBagian = semua('[data-tab-aplikasi]');
  const formulirAkun = [id('form-masuk'), id('form-daftar')];

  function aturMata(tombol, terlihat) {
    const kolom = id(tombol.getAttribute('aria-controls'));
    const nama = kolom.id === 'daftar-ulangi' ? 'konfirmasi kata sandi' : 'kata sandi';
    const label = `${terlihat ? 'Sembunyikan' : 'Tampilkan'} ${nama}`;
    kolom.type = terlihat ? 'text' : 'password';
    tombol.setAttribute('aria-label', label);
    tombol.title = label;
    tombol.querySelector('use').setAttribute('href', terlihat ? '#i-mata-tutup' : '#i-mata');
  }

  function bukaTabAkun(nama) {
    if (data.sibuk) return;
    const dari = id(`${data.tabAkun}-identitas`);
    const ke = id(`${nama}-identitas`);
    if (dari !== ke && !ke.value) ke.value = dari.value;
    if (nama !== data.tabAkun) {
      const formLama = id(`form-${data.tabAkun}`);
      semua('input:not([name="identitas"])', formLama).forEach((input) => {
        input.value = '';
      });
      semua('.tombol-mata', formLama).forEach((tombol) => aturMata(tombol, false));
    }
    formulirAkun.forEach(bersihkanGalat);
    data.tabAkun = nama;
    aturTab(tombolAkun, id(`tab-${nama}`));
    id('sapa-akun').textContent = nama === 'masuk' ? 'Selamat datang!' : 'Buat akun baru';
    id('pengantar-akun').textContent =
      nama === 'masuk' ? 'Masuk untuk membuka daftar tugasmu.' : 'Siapkan ruang kecil untuk tugas-tugasmu.';
    maskot(
      'akun',
      'biasa',
      nama === 'masuk' ? 'Halo! Siap bikin\nhari lebih rapi?' : 'Yuk, mulai dari\nsatu langkah!',
    );
  }

  function identitasSah(nilai) {
    if (nilai.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nilai) && nilai.length <= 64;
    return /^[\p{L}\p{N}._-]{3,32}$/u.test(nilai);
  }

  async function kirimAkun(acara) {
    acara.preventDefault();
    if (data.sibuk || data.akun || !akunDidukung) return;
    const form = acara.currentTarget;
    const daftar = form.id === 'form-daftar';
    const kolomIdentitas = form.elements.identitas;
    const kolomSandi = form.elements.sandi;
    const identitas = kolomIdentitas.value.trim().normalize('NFC');
    const sandi = kolomSandi.value;
    const gagal = (pesan, kolom) => {
      tampilGalat(form, pesan, kolom);
      maskot('akun', 'ngantuk', 'Belum berhasil.\nCoba lagi, ya!');
      bunyi('gagal');
    };

    bersihkanGalat(form);
    if (!identitas) return gagal('Isi email atau nama pengguna dulu, ya.', kolomIdentitas);
    if (!identitasSah(identitas)) {
      const pesan = identitas.includes('@')
        ? 'Periksa lagi format emailmu, ya.'
        : 'Nama pengguna perlu 3–32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.';
      return gagal(pesan, kolomIdentitas);
    }
    if (!sandi) return gagal('Isi kata sandi dulu, ya.', kolomSandi);
    if (daftar && sandi.length < 6) return gagal('Pilih kata sandi minimal 6 karakter, ya.', kolomSandi);
    if (daftar && sandi !== form.elements.ulangi.value)
      return gagal('Kata sandi dan ulangannya belum sama.', form.elements.ulangi);
    if (sandi.length > 128) return gagal('Kata sandi maksimal 128 karakter.', kolomSandi);

    const tombol = form.querySelector('[type="submit"]');
    const label = tombol.querySelector('span');
    const teksTombol = label.textContent;
    let akun,
      galat,
      sudahDaftar = false;
    label.textContent = 'Sebentar…';
    try {
      akun = await tulisKeServer(
        async () => {
          if (daftar) {
            await api.daftar(identitas, sandi, setelanSuara());
            sudahDaftar = true;
          }
          return api.masuk(identitas, sandi);
        },
        semua('input, button', form),
      );
    } catch (kesalahan) {
      galat = kesalahan;
    } finally {
      label.textContent = teksTombol;
    }
    if (galat) {
      if (sudahDaftar) {
        bukaTabAkun('masuk');
        id('masuk-identitas').value = identitas;
        tampilGalat(
          id('form-masuk'),
          'Akun sudah dibuat, tapi sesi belum terbuka. Coba masuk dari tab ini.',
          id('masuk-sandi'),
        );
        return;
      }
      const kolom =
        galat.kode === 'login-gagal'
          ? kolomSandi
          : galat.status === 409 || galat.kode === 'identitas' || galat.kolom?.identitas
            ? kolomIdentitas
            : galat.kolom?.sandi
              ? kolomSandi
              : null;
      gagal(galat.kolom?.identitas || galat.kolom?.sandi || pesanApi(galat), kolom);
      if (!kolom) tombol.focus();
      return;
    }
    maskot('akun', 'senang', 'Berhasil!\nSelamat datang.');
    tampilSesi(akun, daftar ? 'Akun siap!\nSelamat datang.' : 'Berhasil masuk!\nSelamat datang.');
    notifikasi(daftar ? 'Akun berhasil dibuat!' : 'Berhasil masuk!', `Halo, ${akun.nama}!`);
    bunyi('masuk');
  }

  function aturTema(tema = 'peach') {
    const terpilih = TEMA.includes(tema) ? tema : 'peach';
    document.documentElement.dataset.tema = terpilih;
    const warnaLangit = { peach: '#b9d7fa', mint: '#bde9e3', lavender: '#c2cafa', malam: '#212744' };
    document.querySelector('meta[name="theme-color"]').content = warnaLangit[terpilih];
  }

  function hapusSambutan() {
    clearTimeout(timerSambutan);
    data.sambutan = '';
  }

  function tampilSesi(akun, sambutan = '', demo = false) {
    versiData++;
    hapusSambutan();
    data.akun = akun;
    data.demo = demo;
    id('info-penyimpanan').textContent = demo ? 'Demo: perubahan tidak disimpan' : 'Tersimpan di server';
    data.sambutan = sambutan;
    id('layar-akun').hidden = Boolean(akun);
    id('layar-aplikasi').hidden = !akun;
    id('jendela').classList.toggle('masuk-akun', Boolean(akun));
    aturTema(akun?.tema);
    formulirAkun.forEach((form) => {
      form.reset();
      bersihkanGalat(form);
    });
    semua('.tombol-mata').forEach((tombol) => aturMata(tombol, false));
    aturFormTugas();
    tutupSuntingProfil();
    gambarAvatar(id('avatar-profil'), akun?.avatar, akun?.foto);
    renderSuara();
    id('cari-tugas').value = '';
    id('filter-tugas').value = 'semua';
    if (akun) {
      id('nama-sesi').textContent = akun.nama;
      bukaBagian('tugas');
      if (sambutan) {
        if (data.jendela === 'buka') id('tab-tugas').focus();
        timerSambutan = setTimeout(() => {
          data.sambutan = '';
          if (data.akun && data.tab === 'tugas') renderMaskotTugas(ringkasan(data.akun.tugas, tanggalISO()));
        }, 2500);
      }
    } else {
      id('nama-sesi').textContent = '';
      [
        'daftar-tugas',
        'grafik-mingguan',
        'daftar-kategori',
        'nama-profil',
        'email-profil',
        'tanggal-profil',
      ].forEach((nama) => id(nama).replaceChildren());
      bukaTabAkun('masuk');
      if (!akunDidukung)
        id('pengantar-akun').textContent =
          'Coba demo di sini. Untuk masuk ke akun, buka Ruang Awan di tab baru.';
    }
  }

  function bukaBagian(nama) {
    if (!data.akun) return;
    data.tab = nama;
    aturTab(tombolBagian, id(`tab-${nama}`));
    renderBagian();
  }

  function renderBagian() {
    if (!data.akun) return;
    if (data.tab === 'tugas') renderTugas();
    else if (data.tab === 'dasbor') renderDasbor();
    else renderProfil();
  }

  function aturSibuk(aktif) {
    if (aktif) versiData++;
    data.sibuk = aktif;
    id('isi-jendela').setAttribute('aria-busy', aktif);
  }

  // Tahan pengiriman ganda sampai server mengonfirmasi perubahan.
  async function tulisKeServer(aksi, kendali = []) {
    const sebelumnya = kendali.map((elemen) => elemen.disabled);
    aturSibuk(true);
    kendali.forEach((elemen) => {
      elemen.disabled = true;
    });
    try {
      return await aksi();
    } finally {
      kendali.forEach((elemen, i) => {
        elemen.disabled = sebelumnya[i];
      });
      aturSibuk(false);
    }
  }

  const pesanApi = (galat) => (galat?.status !== undefined ? galat.message : 'Coba lagi sebentar, ya.');

  function tanganiSesi(galat) {
    if (galat.status !== 401 && galat.kode !== 'sesi-berubah') return false;
    tampilSesi(null);
    id('tab-masuk').focus();
    notifikasi('Sesi sudah berubah', 'Masuk lagi untuk membuka tugasmu.');
    return true;
  }

  function gagalSimpan(galat, judul = 'Belum tersimpan', bisaHilang = false) {
    if (tanganiSesi(galat)) return;
    if (bisaHilang && galat.status === 404) {
      notifikasi('Tugas tidak ditemukan', 'Perubahan dari perangkat lain akan dimuat.');
      segarkanSesi({ paksa: true });
    } else notifikasi(judul, pesanApi(galat));
  }

  function pakaiProfil(baru) {
    data.akun = { ...data.akun, ...baru };
    id('nama-sesi').textContent = data.akun.nama;
    aturTema(data.akun.tema);
    if (data.tab === 'profil') renderProfil();
    else renderSuara();
  }

  async function simpanPreferensi(perubahan, kendali) {
    if (data.sibuk) {
      if (data.tab === 'profil') renderProfil();
      else renderSuara();
      return false;
    }
    try {
      const baru = data.demo
        ? perubahan
        : await tulisKeServer(() => api.preferensi(data.akun.id, perubahan), [kendali]);
      pakaiProfil(baru);
      return true;
    } catch (galat) {
      gagalSimpan(galat);
      if (data.akun && data.tab === 'profil') renderProfil();
      else renderSuara();
      return false;
    }
  }

  function gabungTugas(baru) {
    let ada = false;
    const tugas = data.akun.tugas.map((lama) => {
      if (lama.id !== baru.id) return lama;
      ada = true;
      return baru;
    });
    if (!ada) tugas.push(baru);
    data.akun.tugas = tugas.sort(urutkanTugas);
  }

  // Tugas aktif tampil dulu. Dalam tiap kelompok, tenggat terdekat tampil paling atas.
  function urutkanTugas(a, b) {
    if (a.selesai !== b.selesai) return Number(a.selesai) - Number(b.selesai);
    const tenggatA = a.tenggat || '99999';
    const tenggatB = b.tenggat || '99999';
    return tenggatA.localeCompare(tenggatB) || b.dibuatPada - a.dibuatPada;
  }

  function keteranganTenggat(tugas, hariIni) {
    const selisih = selisihHari(tugas.tenggat, hariIni);
    if (!tugas.selesai) {
      if (selisih < 0) return `Terlewat ${Math.abs(selisih)} hari`;
      if (selisih === 0) return 'Deadline hari ini';
      if (selisih === 1) return 'Deadline besok';
    }
    const tanggal = new Date(`${tugas.tenggat}T00:00:00`);
    return `Tenggat: ${(tugas.tenggat.slice(0, 4) === hariIni.slice(0, 4) ? formatPendek : formatPanjang).format(tanggal)}`;
  }

  function buatBaris(tugas, hariIni) {
    const salinan = id('templat-tugas').content.cloneNode(true);
    const baris = salinan.querySelector('li');
    baris.dataset.id = tugas.id;
    baris.dataset.prioritas = tugas.prioritas;
    baris.classList.toggle('is-selesai', tugas.selesai);
    const centang = baris.querySelector('input');
    centang.checked = tugas.selesai;
    centang.setAttribute(
      'aria-label',
      `Tandai ${tugas.judul} ${tugas.selesai ? 'belum selesai' : 'selesai'}`,
    );
    baris.querySelector('.nama-tugas').textContent = tugas.judul;
    const kategori = baris.querySelector('.kategori-tugas');
    kategori.textContent = tugas.kategori;
    kategori.dataset.kategori = tugas.kategori;
    baris.querySelector('.prioritas-tugas').textContent = tugas.prioritas;
    baris.querySelector('.prioritas-tugas').title = `Prioritas ${tugas.prioritas.toLowerCase()}`;
    if (tugas.tenggat) {
      const tenggat = baris.querySelector('.tenggat-tugas');
      tenggat.hidden = false;
      tenggat.classList.toggle('terlewat', Boolean(terlewat(tugas, hariIni)));
      tenggat.lastElementChild.textContent = keteranganTenggat(tugas, hariIni);
    }
    const edit = baris.querySelector('.tombol-edit');
    edit.setAttribute('aria-label', `Edit ${tugas.judul}`);
    edit.setAttribute('aria-controls', 'form-tugas');
    edit.setAttribute('aria-expanded', data.suntingTugas === tugas.id);
    edit.title = 'Edit tugas';
    const hapus = baris.querySelector('.tombol-hapus');
    hapus.setAttribute('aria-label', `Hapus ${tugas.judul}`);
    hapus.title = 'Hapus tugas';
    return salinan;
  }

  function renderDaftar(umumkan = false) {
    if (!data.akun) return;
    const tugas = data.akun.tugas;
    const hariIni = tanggalISO();
    const cari = id('cari-tugas').value.trim().toLocaleLowerCase('id-ID');
    const filter = id('filter-tugas').value;
    const hasil = tugas
      .filter((item) => {
        const cocok = item.judul.toLocaleLowerCase('id-ID').includes(cari);
        if (!cocok) return false;
        if (filter === 'selesai') return item.selesai;
        if (filter === 'belum') return !item.selesai;
        if (filter === 'terlewat') return terlewat(item, hariIni);
        return true;
      })
      .sort(urutkanTugas);
    const daftar = document.createDocumentFragment();
    hasil.forEach((item) => daftar.append(buatBaris(item, hariIni)));
    id('daftar-tugas').replaceChildren(daftar);
    id('daftar-tugas').hidden = !hasil.length;
    id('daftar-kosong').hidden = Boolean(hasil.length);
    const disaring = Boolean(cari) || filter !== 'semua';
    id('judul-kosong').textContent = disaring ? 'Tidak ada tugas yang cocok.' : 'Belum ada tugas.';
    id('teks-kosong').textContent = disaring
      ? 'Coba ubah kata kunci atau filtermu.'
      : 'Tulis satu hal kecil untuk memulai.';
    id('reset-filter').hidden = !disaring;
    id('hasil-cari').textContent = umumkan ? `${hasil.length} tugas ditemukan.` : '';
  }

  function renderMaskotTugas(stat) {
    if (data.sambutan) maskot('tugas', 'senang', data.sambutan);
    else if (!stat.total) maskot('tugas', 'ngantuk', 'Satu tugas kecil\ndulu, yuk!');
    else if (!stat.belum) maskot('tugas', 'senang', 'Hore, semuanya\nsudah selesai!');
    else maskot('tugas', 'biasa', 'Semangat!\nPelan-pelan, ya.');
  }

  function renderTugas() {
    const stat = ringkasan(data.akun.tugas, tanggalISO());
    id('persen-tugas').textContent = `${stat.persen}%`;
    id('sisa-tugas').textContent = `${stat.belum} tugas tersisa`;
    meter('meter-tugas', stat.persen);
    id('hapus-selesai').disabled = !stat.selesai;
    renderMaskotTugas(stat);
    renderDaftar();
  }

  function isiPenghitung() {
    id('hitung-judul').textContent = `${id('judul-tugas').value.length}/60`;
  }

  function isyaratTenggat() {
    const input = id('tenggat-tugas');
    input.parentElement.classList.toggle('berisi', Boolean(input.value));
  }

  function aturFormTugas(tugas = null) {
    const form = id('form-tugas');
    data.suntingTugas = tugas?.id ?? null;
    form.dataset.mode = tugas ? 'edit' : 'tambah';
    form.reset();
    bersihkanGalat(form);
    if (tugas) {
      for (const nama of ['judul', 'kategori', 'prioritas', 'tenggat'])
        form.elements[nama].value = tugas[nama];
    }
    id('status-sunting-tugas').hidden = !tugas;
    id('batal-tugas').hidden = !tugas;
    id('kirim-tugas').querySelector('span').textContent = tugas ? 'Simpan tugas' : 'Tambah tugas';
    id('kirim-tugas')
      .querySelector('use')
      .setAttribute('href', tugas ? '#i-simpan' : '#i-tambah');
    isiPenghitung();
    isyaratTenggat();
  }

  function mulaiSuntingTugas(baris) {
    const tugas = data.akun.tugas.find((item) => item.id === baris.dataset.id);
    if (!tugas) return;
    if (tugas.id !== data.suntingTugas) aturFormTugas(tugas);
    renderDaftar();
    id('judul-tugas').focus();
  }

  function batalSuntingTugas() {
    if (data.sibuk) return;
    const lama = data.suntingTugas;
    if (!lama) return;
    aturFormTugas();
    renderDaftar();
    const baris = [...id('daftar-tugas').children].find((item) => item.dataset.id === lama);
    (baris?.querySelector('.tombol-edit') || id('judul-tugas')).focus();
  }

  async function simpanTugas(acara) {
    acara.preventDefault();
    if (!data.akun || data.sibuk) return;
    const form = acara.currentTarget;
    bersihkanGalat(form);
    const judul = form.elements.judul.value.trim();
    const tenggat = form.elements.tenggat;
    if (!judul || judul.length > 60) {
      tampilGalat(
        form,
        judul ? 'Judulnya maksimal 60 karakter, ya.' : 'Tulis judul tugasnya dulu, ya.',
        form.elements.judul,
      );
      return;
    }
    if (!tenggat.validity.valid) {
      tampilGalat(form, 'Tanggalnya belum valid. Periksa lagi, ya.', tenggat);
      return;
    }
    const lama = data.akun.tugas.find((item) => item.id === data.suntingTugas);
    if (data.suntingTugas && !lama) {
      aturFormTugas();
      renderTugas();
      notifikasi('Tugas sudah dihapus', 'Daftar berubah di perangkat lain.');
      id('judul-tugas').focus();
      return;
    }
    const isian = {
      judul,
      kategori: form.elements.kategori.value,
      prioritas: form.elements.prioritas.value,
      tenggat: tenggat.value,
    };
    try {
      const baru = data.demo
        ? { ...(lama || { id: `demo-${++urutanDemo}`, selesai: false, dibuatPada: Date.now() }), ...isian }
        : await tulisKeServer(
            () => api.simpanTugas(data.akun.id, lama?.id, isian),
            semua('input, select, button', form),
          );
      gabungTugas(baru);
    } catch (galat) {
      if (galat.status === 400) {
        const [nama, pesan] = Object.entries(galat.kolom || {})[0] || [];
        tampilGalat(form, pesan || pesanApi(galat), form.elements[nama] || null);
      } else gagalSimpan(galat, 'Tugas belum tersimpan', true);
      return;
    }
    hapusSambutan();
    aturFormTugas();
    if (!lama) {
      id('cari-tugas').value = '';
      id('filter-tugas').value = 'semua';
    }
    renderBagian();
    if (data.tab === 'tugas') {
      const baris = lama && [...id('daftar-tugas').children].find((item) => item.dataset.id === lama.id);
      (baris?.querySelector('.tombol-edit') || form.elements.judul).focus();
    }
    notifikasi(
      lama ? 'Tugas diperbarui' : 'Tugas ditambahkan',
      lama ? '' : 'Satu langkah kecil sudah dimulai.',
    );
    bunyi(lama ? 'simpan' : 'tambah');
  }

  function fokusBaris(idTugas, index, selektor) {
    const baris = [...id('daftar-tugas').children];
    const berikutnya = baris.find((item) => item.dataset.id === idTugas) || baris[index] || baris[index - 1];
    (berikutnya?.querySelector(selektor) || id('filter-tugas')).focus({ preventScroll: true });
  }

  async function ubahCentang(acara) {
    if (!data.akun || !acara.target.matches('input[type="checkbox"]')) return;
    const centang = acara.target;
    const baris = centang.closest('li');
    const lama = data.akun.tugas.find((item) => item.id === baris.dataset.id);
    if (!lama) return;
    const selesai = centang.checked;
    centang.checked = lama.selesai;
    if (data.sibuk) return;
    const index = [...baris.parentElement.children].indexOf(baris);
    const riwayat = data.akun.riwayatSelesai;
    const pernah = riwayat.some((item) => item.id === lama.id);
    const levelLama = indexLevel(riwayat.length);
    try {
      const hasil = data.demo
        ? { tugas: { ...lama, selesai }, pertamaSelesaiPada: selesai && !pernah ? Date.now() : null }
        : await tulisKeServer(() => api.centang(data.akun.id, lama.id, selesai), [centang]);
      gabungTugas(hasil.tugas);
      if (hasil.pertamaSelesaiPada && !pernah) {
        riwayat.push({ id: lama.id, pertamaSelesaiPada: hasil.pertamaSelesaiPada });
      }
    } catch (galat) {
      gagalSimpan(galat, 'Centang belum tersimpan', true);
      if (centang.isConnected && data.tab === 'tugas') centang.focus({ preventScroll: true });
      return;
    }
    hapusSambutan();
    renderBagian();
    if (data.tab === 'tugas') fokusBaris(lama.id, index, 'input');
    const levelBaru = indexLevel(riwayat.length);
    if (levelBaru > levelLama) {
      notifikasi('Level naik!', `Sekarang: ${LEVEL[levelBaru]}.`);
      bunyi('level');
    } else if (selesai && data.akun.tugas.every((item) => item.selesai)) {
      notifikasi('Semua selesai!', 'Si Kucing Awan ikut senang!');
      bunyi('semua');
    } else bunyi(selesai ? 'selesai' : 'kembali');
  }

  async function aksiPadaTugas(acara) {
    if (!data.akun || data.sibuk) return;
    const tombol = acara.target.closest('.tombol-hapus, .tombol-edit');
    if (!tombol) return;
    const baris = tombol.closest('li');
    if (tombol.matches('.tombol-edit')) return mulaiSuntingTugas(baris);
    const idTugas = baris.dataset.id;
    const index = [...baris.parentElement.children].indexOf(baris);
    try {
      if (!data.demo) await tulisKeServer(() => api.hapusTugas(data.akun.id, idTugas), [tombol]);
    } catch (galat) {
      gagalSimpan(galat, 'Tugas belum dihapus', true);
      return;
    }
    data.akun.tugas = data.akun.tugas.filter((item) => item.id !== idTugas);
    if (data.suntingTugas === idTugas) aturFormTugas();
    hapusSambutan();
    renderBagian();
    if (data.tab === 'tugas') fokusBaris(null, index, '.tombol-hapus');
    notifikasi('Tugas dihapus');
    bunyi('hapus');
  }

  async function hapusYangSelesai() {
    if (!data.akun || data.sibuk) return;
    let dihapus;
    try {
      dihapus = data.demo
        ? data.akun.tugas.filter((item) => item.selesai).map((item) => item.id)
        : await tulisKeServer(() => api.hapusYangSelesai(data.akun.id), [id('hapus-selesai')]);
    } catch (galat) {
      gagalSimpan(galat, 'Tugas selesai belum dihapus');
      return;
    }
    const kunci = new Set(dihapus);
    data.akun.tugas = data.akun.tugas.filter((item) => !kunci.has(item.id));
    if (kunci.has(data.suntingTugas)) aturFormTugas();
    hapusSambutan();
    renderBagian();
    if (data.tab === 'tugas') id('filter-tugas').focus({ preventScroll: true });
    if (kunci.size) {
      notifikasi('Tugas selesai dihapus', `${kunci.size} tugas dibersihkan dari daftar.`);
      bunyi('hapus');
    }
    if (!data.demo) segarkanSesi({ paksa: true });
  }

  function renderGrafik(riwayat) {
    const hitung = new Map();
    riwayat.forEach(({ pertamaSelesaiPada }) => {
      const tanggal = tanggalISO(new Date(pertamaSelesaiPada));
      hitung.set(tanggal, (hitung.get(tanggal) || 0) + 1);
    });
    const hariIni = new Date();
    const hari = Array.from({ length: 7 }, (_, index) => {
      const tanggal = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate() - (6 - index));
      return { tanggal, iso: tanggalISO(tanggal), jumlah: hitung.get(tanggalISO(tanggal)) || 0 };
    });
    const maksimum = Math.max(3, ...hari.map((item) => item.jumlah));
    const isi = hari.map(({ tanggal, iso, jumlah }, index) => {
      const baris = document.createElement('li');
      baris.className = `hari-grafik${index === 6 ? ' hari-ini' : ''}`;
      baris.title = `${formatPanjang.format(tanggal)}: ${jumlah} tugas selesai`;
      const deskripsi = document.createElement('span');
      deskripsi.className = 'sr';
      deskripsi.textContent = baris.title;
      const angka = document.createElement('span');
      angka.textContent = jumlah;
      angka.setAttribute('aria-hidden', 'true');
      const kanal = document.createElement('div');
      kanal.className = 'kanal-grafik';
      kanal.setAttribute('aria-hidden', 'true');
      const batang = document.createElement('span');
      batang.className = jumlah ? 'batang-grafik' : 'batang-grafik nol';
      batang.style.setProperty('--tinggi', jumlah ? `max(3px, ${bagiPersen(jumlah, maksimum)}%)` : '0%');
      kanal.append(batang);
      const label = document.createElement('time');
      label.dateTime = iso;
      label.textContent = formatHari.format(tanggal);
      label.setAttribute('aria-hidden', 'true');
      baris.append(deskripsi, angka, kanal, label);
      return baris;
    });
    id('grafik-mingguan').replaceChildren(...isi);
  }

  function renderKategori(tugas) {
    const isi = KATEGORI.map((kategori) => {
      const jumlah = tugas.filter((item) => item.kategori === kategori).length;
      const baris = document.createElement('li');
      const kepala = document.createElement('div');
      const nama = document.createElement('span');
      const titik = document.createElement('i');
      titik.className = 'titik-kategori';
      titik.dataset.kategori = kategori;
      titik.setAttribute('aria-hidden', 'true');
      nama.append(titik, kategori);
      const angka = document.createElement('span');
      angka.textContent = `${jumlah} tugas`;
      kepala.append(nama, angka);
      const meterKategori = document.createElement('div');
      meterKategori.className = 'meter-mini';
      meterKategori.setAttribute('aria-hidden', 'true');
      const isiMeter = document.createElement('span');
      isiMeter.dataset.kategori = kategori;
      isiMeter.style.setProperty('--porsi', `${bagiPersen(jumlah, tugas.length)}%`);
      meterKategori.append(isiMeter);
      baris.append(kepala, meterKategori);
      return baris;
    });
    id('daftar-kategori').replaceChildren(...isi);
  }

  function renderDasbor() {
    const { tugas, riwayatSelesai } = data.akun;
    const stat = ringkasan(tugas, tanggalISO());
    ['total', 'selesai', 'belum', 'terlewat'].forEach((nama) => {
      id(`stat-${nama}`).textContent = stat[nama];
    });
    id('persen-dasbor').textContent = `${stat.persen}%`;
    id('rincian-progres').textContent = `${stat.selesai} dari ${stat.total} tugas selesai`;
    meter('meter-dasbor', stat.persen);
    renderGrafik(riwayatSelesai);
    renderKategori(tugas);
  }

  // Form profil punya draf terpisah; data asli baru berubah saat pengguna menyimpan.
  const AVATAR = ['awan', 'persik', 'mint', 'lavender'];
  const avatarSah = (nama) => (AVATAR.includes(nama) ? nama : 'awan');
  const fotoSah = (foto) =>
    typeof foto === 'string' &&
    foto.length <= 240_000 &&
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(foto);

  function gambarAvatar(elemen, avatar, foto) {
    elemen.dataset.avatar = avatarSah(avatar);
    const gambar = elemen.querySelector('img');
    const tampilFoto = fotoSah(foto);
    elemen.querySelector('svg').toggleAttribute('hidden', tampilFoto);
    gambar.hidden = !tampilFoto;
    if (tampilFoto && gambar.getAttribute('src') !== foto) gambar.src = foto;
    if (!tampilFoto) gambar.removeAttribute('src');
  }

  function gambarDraf() {
    const { avatar, foto } = data.suntingProfil;
    gambarAvatar(id('pratinjau-avatar'), avatar, foto);
    semua('input[name="avatar"]').forEach((pilihan) => {
      pilihan.checked = !foto && pilihan.value === avatar;
    });
  }

  function tutupSuntingProfil(fokus = false) {
    data.suntingProfil = null;
    const form = id('form-profil');
    form.hidden = true;
    form.reset();
    bersihkanGalat(form);
    id('isian-profil').disabled = false;
    id('simpan-profil').disabled = false;
    id('batal-profil').disabled = false;
    id('status-foto').textContent = '';
    id('buka-profil').setAttribute('aria-expanded', false);
    gambarAvatar(id('pratinjau-avatar'), 'awan', null);
    if (fokus && data.tab === 'profil') id('buka-profil').focus();
  }

  const namaUntukMasuk = () => id('identitas-baru').value.trim().normalize('NFC');
  const perluSandiProfil = () => !data.demo && namaUntukMasuk().toLowerCase() !== data.akun.identitas;

  function isyaratSandiProfil() {
    if (!data.suntingProfil) return;
    const perluSandi = perluSandiProfil();
    const kolom = id('sandi-profil');
    id('konfirmasi-identitas').hidden = !perluSandi;
    kolom.disabled = !perluSandi;
    kolom.required = perluSandi;
    if (!perluSandi) kolom.value = '';
  }

  function bukaSuntingProfil() {
    if (!data.akun) return;
    if (data.suntingProfil) {
      if (!data.suntingProfil.sibuk) tutupSuntingProfil(true);
      return;
    }
    const { nama, identitas, avatar, foto } = data.akun;
    data.suntingProfil = {
      avatar: avatarSah(avatar),
      foto: fotoSah(foto) ? foto : null,
      nomorFoto: 0,
      sibuk: false,
    };
    id('nama-tampilan').value = nama;
    id('identitas-baru').value = data.demo ? '' : identitas;
    id('identitas-baru').disabled = data.demo;
    id('identitas-baru').placeholder = data.demo ? 'Hanya untuk akun terdaftar' : '';
    id('bantuan-identitas').textContent = data.demo
      ? 'Masuk ke akun untuk mengganti identitas masuk.'
      : 'Untuk menggantinya, masukkan kata sandi saat ini.';
    gambarDraf();
    isyaratSandiProfil();
    id('form-profil').hidden = false;
    id('buka-profil').setAttribute('aria-expanded', true);
    id('nama-tampilan').focus();
  }

  // Potong foto menjadi persegi 160 piksel. Hanya salinan kecil ini yang dikirim ke server saat disimpan.
  async function kecilkanFoto(berkas) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(berkas.type))
      throw new Error('Pakai foto JPG, PNG, atau WebP, ya.');
    if (berkas.size > 5_000_000) throw new Error('Fotomu lebih dari 5 MB. Pilih yang lebih kecil, ya.');
    const isi = await new Promise((berhasil, gagal) => {
      const pembaca = new FileReader();
      pembaca.onload = () => berhasil(pembaca.result);
      pembaca.onerror = pembaca.onabort = () => gagal(new Error('Berkas fotonya tidak bisa dibaca.'));
      pembaca.readAsDataURL(berkas);
    });
    const gambar = new Image();
    gambar.src = isi;
    try {
      await gambar.decode();
    } catch {
      throw new Error('Fotonya tidak bisa dibuka. Coba foto lain, ya.');
    }
    const { naturalWidth: lebar, naturalHeight: tinggi } = gambar;
    const sisi = Math.min(lebar, tinggi);
    const kanvas = document.createElement('canvas');
    kanvas.width = kanvas.height = 160;
    const kuas = kanvas.getContext('2d');
    if (!kuas || !sisi) throw new Error('Fotonya belum bisa diproses. Coba foto lain, ya.');
    kuas.drawImage(gambar, (lebar - sisi) / 2, (tinggi - sisi) / 2, sisi, sisi, 0, 0, 160, 160);
    return kanvas.toDataURL('image/png');
  }

  async function bacaFotoProfil(acara) {
    const draf = data.suntingProfil;
    const input = acara.currentTarget;
    const berkas = input.files[0];
    if (!draf || draf.sibuk || !berkas) return;
    input.value = '';
    const nomor = ++draf.nomorFoto;
    const masihTerpilih = () => data.suntingProfil === draf && draf.nomorFoto === nomor;
    const form = id('form-profil');
    bersihkanGalat(form);
    id('status-foto').textContent = 'Menyiapkan foto…';
    id('simpan-profil').disabled = true;
    try {
      const foto = await kecilkanFoto(berkas);
      if (!masihTerpilih()) return;
      draf.foto = foto;
      gambarDraf();
      id('status-foto').textContent = 'Foto siap disimpan.';
    } catch (galat) {
      if (!masihTerpilih()) return;
      id('status-foto').textContent = '';
      tampilGalat(form, galat.message || 'Foto belum bisa diproses.', input);
    } finally {
      if (masihTerpilih()) id('simpan-profil').disabled = false;
    }
  }

  async function simpanProfil(acara) {
    acara.preventDefault();
    const draf = data.suntingProfil;
    if (!data.akun || !draf || data.sibuk || draf.sibuk || id('simpan-profil').disabled) return;
    const form = acara.currentTarget;
    bersihkanGalat(form);
    const nama = id('nama-tampilan').value.trim().normalize('NFC');
    const identitas = data.demo ? data.akun.identitas : namaUntukMasuk();
    const kolomSandi = id('sandi-profil');
    if (nama.length < 2 || nama.length > 64)
      return tampilGalat(form, 'Nama tampilan perlu 2–64 karakter, ya.', id('nama-tampilan'));
    if (!data.demo && !identitasSah(identitas))
      return tampilGalat(
        form,
        'Masukkan email yang valid atau nama pengguna 3–32 karakter.',
        id('identitas-baru'),
      );
    if (perluSandiProfil() && !kolomSandi.value)
      return tampilGalat(form, 'Isi kata sandi saat ini untuk mengganti identitas masuk.', kolomSandi);

    const perubahan = { nama, identitas, avatar: draf.avatar, foto: draf.foto };
    const sandi = perluSandiProfil() ? kolomSandi.value : undefined;
    draf.sibuk = true;
    try {
      const baru = data.demo
        ? perubahan
        : await tulisKeServer(
            () => api.profil(data.akun.id, perubahan, sandi),
            [id('isian-profil'), id('simpan-profil'), id('batal-profil')],
          );
      if (data.suntingProfil !== draf) return;
      pakaiProfil(baru);
    } catch (galat) {
      if (tanganiSesi(galat)) return;
      const kolom =
        galat.kode === 'sandi-profil'
          ? kolomSandi
          : galat.kode === 'identitas' || galat.kode === 'identitas-terpakai'
            ? id('identitas-baru')
            : galat.kode === 'foto'
              ? id('foto-baru')
              : null;
      tampilGalat(form, Object.values(galat.kolom || {})[0] || pesanApi(galat), kolom);
      return;
    } finally {
      draf.sibuk = false;
    }
    tutupSuntingProfil(true);
    renderProfil();
    notifikasi('Profil diperbarui!', `Hai, ${nama}!`);
    bunyi('simpan');
  }

  function renderProfil() {
    const akun = data.akun;
    id('nama-profil').textContent = akun.nama;
    id('email-profil').textContent = `Masuk: ${akun.identitas}`;
    id('email-profil').hidden = data.demo || akun.identitas === akun.nama;
    gambarAvatar(id('avatar-profil'), akun.avatar, akun.foto);
    renderSuara();
    const tanggal = new Date(akun.bergabungPada);
    id('tanggal-profil').dateTime = tanggalISO(tanggal);
    id('tanggal-profil').textContent = formatPanjang.format(tanggal);
    const jumlah = akun.riwayatSelesai.length;
    const level = indexLevel(jumlah);
    const sudah = jumlah % TUGAS_PER_LEVEL;
    const maksimum = level === LEVEL.length - 1;
    id('nomor-level').textContent = `Level ${String(level + 1).padStart(2, '0')}`;
    id('nama-level').textContent = LEVEL[level];
    id('progres-level').textContent = maksimum
      ? 'Level tertinggi tercapai!'
      : `${sudah}/${TUGAS_PER_LEVEL} tugas menuju ${LEVEL[level + 1]}.`;
    meter('meter-level', maksimum ? 100 : bagiPersen(sudah, TUGAS_PER_LEVEL));
    semua('input[name="tema"]').forEach((input) => {
      input.checked = input.value === akun.tema;
    });
  }

  function aturJendela(status) {
    const sebelumnya = data.jendela;
    data.jendela = status;
    id('jendela').hidden = status === 'tutup';
    id('peluncur').hidden = status !== 'tutup';
    const kecil = status === 'kecil';
    const tombol = id('kecilkan');
    id('jendela').classList.toggle('dikecilkan', kecil);
    id('isi-jendela').hidden = kecil;
    tombol.setAttribute('aria-expanded', !kecil);
    tombol.setAttribute('aria-label', kecil ? 'Pulihkan jendela' : 'Kecilkan jendela');
    tombol.title = tombol.getAttribute('aria-label');
    tombol.querySelector('use').setAttribute('href', kecil ? '#i-besarkan' : '#i-kecilkan');
    if (status === 'tutup') id('buka-jendela').focus();
    else if (sebelumnya === 'tutup') tombol.focus();
  }

  // Contoh interaktif: tugas demo tidak pernah masuk penyimpanan akun.
  function mulaiDemo() {
    if (data.akun || data.sibuk) return;
    const sekarang = new Date();
    const tanggalGeser = (selisih) => {
      const tanggal = new Date(sekarang);
      tanggal.setDate(tanggal.getDate() + selisih);
      return tanggalISO(tanggal);
    };
    const tugas = [
      {
        id: 'contoh-1',
        judul: 'Rapikan catatan kuliah',
        kategori: 'Kuliah',
        prioritas: 'Tinggi',
        tenggat: tanggalGeser(-1),
        selesai: false,
      },
      {
        id: 'contoh-2',
        judul: 'Siapkan agenda rapat',
        kategori: 'Organisasi',
        prioritas: 'Sedang',
        tenggat: tanggalGeser(0),
        selesai: false,
      },
      {
        id: 'contoh-3',
        judul: 'Baca dua halaman buku',
        kategori: 'Pribadi',
        prioritas: 'Rendah',
        tenggat: tanggalGeser(1),
        selesai: true,
      },
    ].map((contoh) => ({ ...contoh, dibuatPada: sekarang.getTime() }));
    const akun = {
      id: 'demo',
      suara: setelanSuara(),
      nama: 'Teman Awan',
      identitas: 'Teman Awan',
      tema: 'peach',
      bergabungPada: sekarang.getTime(),
      tugas,
      riwayatSelesai: [{ id: 'contoh-3', pertamaSelesaiPada: `${tanggalGeser(-1)}T12:00:00` }],
    };
    tampilSesi(akun, 'Yuk, coba atur\ntugasmu!', true);
    bunyi('masuk');
  }

  semua('.tempat-maskot').forEach((tempat) =>
    tempat.replaceWith(id('templat-maskot').content.cloneNode(true)),
  );
  pasangTab(tombolAkun, (tab) => bukaTabAkun(tab.dataset.tabAkun));
  pasangTab(tombolBagian, (tab) => bukaBagian(tab.dataset.tabAplikasi));
  semua('[data-buka-akun]').forEach((tombol) =>
    tombol.addEventListener('click', () => {
      bukaTabAkun(tombol.dataset.bukaAkun);
      id(`tab-${data.tabAkun}`).focus();
    }),
  );
  semua('.tombol-mata').forEach((tombol) =>
    tombol.addEventListener('click', () => {
      aturMata(tombol, id(tombol.getAttribute('aria-controls')).type === 'password');
    }),
  );
  formulirAkun.forEach((form) => {
    form.addEventListener('submit', kirimAkun);
    form.addEventListener('input', () => {
      if (!form.querySelector('.pesan-gagal').hidden) bukaTabAkun(data.tabAkun);
    });
  });
  // Buka kanal audio dari klik atau tombol fisik; tidak memutar apa pun saat halaman dimuat.
  function siapkanAudio(acara) {
    if (!acara.isTrusted) return;
    const { aktif, volume } = setelanSuara();
    if (aktif && volume) audio.siapkan();
  }
  document.addEventListener('click', siapkanAudio, true);
  document.addEventListener(
    'keydown',
    (acara) => {
      if (acara.key === 'Enter' || acara.key === ' ') siapkanAudio(acara);
    },
    true,
  );
  id('alih-suara').addEventListener('click', async (acara) => {
    if (data.sibuk) return;
    const { aktif, volume } = setelanSuara();
    const nyalakan = !aktif || volume === 0;
    if (nyalakan && acara.isTrusted) audio.siapkan();
    else if (!nyalakan) audio.hentikan();
    if (
      (await ubahSuara({ aktif: nyalakan, volume: volume || BAWAAN_SUARA.volume }, acara.currentTarget)) &&
      nyalakan
    )
      bunyi('tes');
  });
  id('volume-suara').addEventListener('input', (acara) => {
    tampilVolume(acara.currentTarget.value);
  });
  id('volume-suara').addEventListener('change', async (acara) => {
    const kolom = acara.currentTarget;
    const volume = Number(kolom.value);
    const opsi = setelanSuara();
    if (acara.isTrusted && opsi.aktif && volume) audio.siapkan();
    if (await ubahSuara({ ...opsi, volume }, kolom)) bunyi('tes');
  });
  id('tes-suara').addEventListener('click', () => bunyi('tes'));
  id('buka-profil').addEventListener('click', bukaSuntingProfil);
  id('batal-profil').addEventListener('click', () => tutupSuntingProfil(true));
  id('identitas-baru').addEventListener('input', isyaratSandiProfil);
  id('foto-baru').addEventListener('change', bacaFotoProfil);
  id('form-profil').addEventListener('submit', simpanProfil);
  id('form-profil').addEventListener('input', (acara) => bersihkanGalat(acara.currentTarget));
  id('form-profil').addEventListener('keydown', (acara) => {
    if (acara.key === 'Escape' && !acara.isComposing && !data.suntingProfil?.sibuk) tutupSuntingProfil(true);
  });
  semua('input[name="avatar"]').forEach((input) =>
    input.addEventListener('change', () => {
      const draf = data.suntingProfil;
      if (!draf || draf.sibuk || !input.checked) return;
      draf.nomorFoto++;
      draf.avatar = avatarSah(input.value);
      draf.foto = null;
      id('simpan-profil').disabled = false;
      id('status-foto').textContent = '';
      gambarDraf();
    }),
  );
  id('coba-demo').addEventListener('click', mulaiDemo);
  id('keluar').addEventListener('click', async (acara) => {
    if (!data.akun || data.sibuk) return;
    const demo = data.demo;
    try {
      if (!demo) await tulisKeServer(() => api.keluar(data.akun.id), [acara.currentTarget]);
    } catch (galat) {
      if (galat.status !== 401) {
        gagalSimpan(galat, 'Belum bisa keluar');
        return;
      }
    }
    tampilSesi(null);
    id(demo || !akunDidukung ? 'coba-demo' : 'tab-masuk').focus();
    notifikasi('Kamu sudah keluar', demo ? '' : 'Tugasmu tetap tersimpan.');
  });
  id('form-tugas').addEventListener('submit', simpanTugas);
  id('batal-tugas').addEventListener('click', batalSuntingTugas);
  id('form-tugas').addEventListener('keydown', (acara) => {
    if (acara.key === 'Escape' && !acara.isComposing && data.suntingTugas) batalSuntingTugas();
  });
  id('form-tugas').addEventListener('input', () => bersihkanGalat(id('form-tugas')));
  id('judul-tugas').addEventListener('input', isiPenghitung);
  id('tenggat-tugas').addEventListener('input', isyaratTenggat);
  id('cari-tugas').addEventListener('input', () => renderDaftar(true));
  id('filter-tugas').addEventListener('change', () => renderDaftar(true));
  id('reset-filter').addEventListener('click', () => {
    id('cari-tugas').value = '';
    id('filter-tugas').value = 'semua';
    renderDaftar(true);
    id('cari-tugas').focus();
  });
  id('daftar-tugas').addEventListener('change', ubahCentang);
  id('daftar-tugas').addEventListener('click', aksiPadaTugas);
  id('hapus-selesai').addEventListener('click', hapusYangSelesai);
  semua('input[name="tema"]').forEach((input) =>
    input.addEventListener('change', async () => {
      if (!data.akun || !input.checked || !TEMA.includes(input.value)) return;
      if (await simpanPreferensi({ tema: input.value }, input)) bunyi('simpan');
    }),
  );
  id('kecilkan').addEventListener('click', () => aturJendela(data.jendela === 'kecil' ? 'buka' : 'kecil'));
  id('tutup').addEventListener('click', () => aturJendela('tutup'));
  id('buka-jendela').addEventListener('click', () => aturJendela('buka'));

  // Perbarui tenggat jika halaman dibiarkan terbuka sampai hari berganti.
  let hariTerakhir = tanggalISO();
  function perbaruiHari() {
    const hari = tanggalISO();
    if (hari !== hariTerakhir) {
      hariTerakhir = hari;
      renderBagian();
    }
  }
  setInterval(perbaruiHari, 30_000);
  // Ambil perubahan dari server saat halaman dimuat atau dibuka kembali.
  // Abaikan hasil pembacaan lama bila pengguna sudah mulai melakukan operasi baru.
  async function segarkanSesi({ awal = false, paksa = false } = {}) {
    if (!akunDidukung || data.demo || data.sibuk || mengambilSesi) return;
    if (!awal && !paksa && performance.now() - terakhirCekSesi < 800) return;
    mengambilSesi = true;
    if (awal) {
      aturSibuk(true);
      id('pengantar-akun').textContent = 'Memeriksa sesi…';
    }
    const saatMulai = versiData;
    let baru, galat;
    try {
      baru = await api.sesi();
    } catch (kesalahan) {
      galat = kesalahan;
    } finally {
      if (awal) aturSibuk(false);
      mengambilSesi = false;
      terakhirCekSesi = performance.now();
    }
    if (saatMulai !== versiData) return;
    if (galat && galat.status !== 401) {
      if (awal) id('pengantar-akun').textContent = pesanApi(galat);
      return;
    }
    if (awal || baru?.id !== data.akun?.id) {
      const sebelumnya = data.akun;
      tampilSesi(baru || null);
      if (sebelumnya && !baru) notifikasi('Sesi berakhir', 'Masuk lagi untuk membuka tugasmu.');
      if (sebelumnya && baru) notifikasi('Akun aktif berubah', `Ruang aktif: ${baru.nama}.`);
    } else if (baru && JSON.stringify(baru) !== JSON.stringify(data.akun)) {
      const baris = document.activeElement.closest('[data-id]');
      const fokus = document.activeElement.matches('input')
        ? 'input'
        : document.activeElement.matches('.tombol-edit')
          ? '.tombol-edit'
          : '.tombol-hapus';
      if (data.suntingTugas && !baru.tugas.some((item) => item.id === data.suntingTugas)) aturFormTugas();
      pakaiProfil(baru);
      if (data.tab !== 'profil') renderBagian();
      if (baris && data.tab === 'tugas') fokusBaris(baris.dataset.id, 0, fokus);
    }
  }

  document.addEventListener('visibilitychange', () => {
    perbaruiHari();
    if (!document.hidden) segarkanSesi();
  });
  window.addEventListener('focus', () => segarkanSesi());
  window.addEventListener('pageshow', (acara) => {
    if (acara.persisted) segarkanSesi({ paksa: true });
  });

  if (diBingkai) {
    // Penampil pratinjau dapat memblokir pengiriman formulir bawaan.
    // Teruskan klik atau Enter ke pemeriksaan JavaScript tanpa navigasi.
    [...formulirAkun, id('form-tugas'), id('form-profil')].forEach((form) => {
      const tombol = form.querySelector('button[type="submit"]');
      const teruskan = (acara) => {
        acara.preventDefault();
        if (!tombol.disabled) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      };
      tombol.addEventListener('click', teruskan);
      form.addEventListener('keydown', (acara) => {
        if (
          acara.key === 'Enter' &&
          !acara.isComposing &&
          acara.target.matches('input:is([type="text"], [type="password"])')
        ) {
          teruskan(acara);
        }
      });
    });
  }
  id('opsi-demo').hidden = false;
  id('alur-akun').hidden = !akunDidukung;
  id('bantuan-pratinjau').hidden = !diBingkai;
  tampilSesi(null);
  segarkanSesi({ awal: true });
})();
