/* Semua permintaan ke Spring Boot di alamat yang sama. Cookie sesi dikelola browser. */
(() => {
  'use strict';

  let csrf = null;
  const label = {
    KULIAH: 'Kuliah',
    ORGANISASI: 'Organisasi',
    PRIBADI: 'Pribadi',
    TINGGI: 'Tinggi',
    SEDANG: 'Sedang',
    RENDAH: 'Rendah',
  };

  class GalatApi extends Error {
    constructor(status, pesan, kode, kolom) {
      super(pesan);
      this.status = status;
      this.kode = kode;
      this.kolom = kolom || {};
    }
  }

  async function kirim(metode, rute, isi, header = {}) {
    const pengendali = new AbortController();
    const timer = setTimeout(() => pengendali.abort(), 10_000);
    let respons, data;
    try {
      respons = await fetch(`/api${rute}`, {
        method: metode,
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...(isi === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...header,
        },
        body: isi === undefined ? undefined : JSON.stringify(isi),
        signal: pengendali.signal,
      });
      if (respons.status !== 204) data = await respons.json();
    } catch {
      throw new GalatApi(0, 'Server belum bisa dihubungi. Periksa koneksi atau coba muat ulang.', 'koneksi');
    } finally {
      clearTimeout(timer);
    }
    if (!respons.ok) {
      const pesan = respons.status >= 500 ? 'Server sedang bermasalah. Coba lagi sebentar.' : data?.pesan;
      throw new GalatApi(
        respons.status,
        pesan || 'Permintaan belum berhasil. Coba lagi, ya.',
        data?.kode,
        data?.kolom,
      );
    }
    return data ?? null;
  }

  async function mutasi(metode, rute, isi, idAkun) {
    // Ulangi sekali hanya jika filter CSRF menolak permintaan sebelum perubahan dijalankan.
    for (let putaran = 0; putaran < 2; putaran++) {
      csrf ??= await kirim('GET', '/akun/csrf');
      try {
        const header = { [csrf.header]: csrf.token };
        if (idAkun) header['X-Akun-Aktif'] = idAkun;
        return await kirim(metode, rute, isi, header);
      } catch (galat) {
        if (galat.kode !== 'csrf') throw galat;
        csrf = null;
      }
    }
    throw new GalatApi(
      403,
      'Cookie sesi belum diterima. Buka aplikasi di tab baru atau izinkan cookie situs, lalu coba lagi.',
      'csrf',
    );
  }

  const bentukProfil = ({ id, namaTampilan, bergabungPada, ...lain }) => ({
    id: String(id),
    nama: namaTampilan,
    bergabungPada: Date.parse(bergabungPada),
    ...lain,
  });
  const bentukTugas = ({ id, judul, kategori, prioritas, tenggat, selesai, dibuatPada }) => ({
    id: String(id),
    judul,
    kategori: label[kategori],
    prioritas: label[prioritas],
    tenggat: tenggat || '',
    selesai,
    dibuatPada: Date.parse(dibuatPada),
  });
  const isiTugas = ({ judul, kategori, prioritas, tenggat }) => ({
    judul,
    kategori: kategori.toUpperCase(),
    prioritas: prioritas.toUpperCase(),
    tenggat: tenggat || null,
  });
  const ruteTugas = (id) => `/tugas/${encodeURIComponent(id)}`;

  async function sesi() {
    const respons = await kirim('GET', '/akun/sesi');
    if (!respons) return null;
    return {
      ...bentukProfil(respons.akun),
      tugas: respons.tugas.map(bentukTugas),
      riwayatSelesai: respons.riwayatSelesai.map(({ id, pertamaSelesaiPada }) => ({
        id: String(id),
        pertamaSelesaiPada: Date.parse(pertamaSelesaiPada),
      })),
    };
  }

  window.ApiAwan = Object.freeze({
    sesi,
    daftar: (identitas, sandi, suara) => mutasi('POST', '/akun/daftar', { identitas, sandi, suara }),
    async masuk(identitas, sandi) {
      const profil = await mutasi('POST', '/akun/masuk', { identitas, sandi });
      csrf = null; // Spring Security merotasi ID sesi dan token setelah login.
      const aktif = await sesi();
      if (!aktif || aktif.id !== String(profil.id)) {
        throw new GalatApi(0, 'Sesi belum bisa dibuka. Coba buka Ruang Awan di tab baru.', 'sesi-belum-siap');
      }
      return aktif;
    },
    async keluar(idAkun) {
      await mutasi('POST', '/akun/keluar', undefined, idAkun);
      csrf = null;
    },
    async profil(idAkun, { nama, ...lain }, sandi) {
      return bentukProfil(
        await mutasi('PUT', '/akun/profil', { namaTampilan: nama, ...lain, sandi }, idAkun),
      );
    },
    async preferensi(idAkun, isi) {
      return bentukProfil(await mutasi('PATCH', '/akun/preferensi', isi, idAkun));
    },
    async simpanTugas(idAkun, idTugas, isi) {
      return bentukTugas(
        await mutasi(
          idTugas ? 'PUT' : 'POST',
          idTugas ? ruteTugas(idTugas) : '/tugas',
          isiTugas(isi),
          idAkun,
        ),
      );
    },
    async centang(idAkun, idTugas, selesai) {
      const hasil = await mutasi('PATCH', `${ruteTugas(idTugas)}/status`, { selesai }, idAkun);
      return { tugas: bentukTugas(hasil), pertamaSelesaiPada: Date.parse(hasil.pertamaSelesaiPada) };
    },
    hapusTugas: (idAkun, idTugas) => mutasi('DELETE', ruteTugas(idTugas), undefined, idAkun),
    async hapusYangSelesai(idAkun) {
      const hasil = await mutasi('DELETE', '/tugas/selesai', undefined, idAkun);
      return hasil.idTugas.map(String);
    },
  });
})();
