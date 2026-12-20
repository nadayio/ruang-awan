package id.ruangawan.backend.tugas;

import id.ruangawan.backend.model.RiwayatSelesai;
import id.ruangawan.backend.model.Tugas;
import id.ruangawan.backend.repository.PenggunaRepository;
import id.ruangawan.backend.repository.RiwayatSelesaiRepository;
import id.ruangawan.backend.repository.TugasRepository;
import id.ruangawan.backend.tugas.DtoTugas.Detail;
import id.ruangawan.backend.tugas.DtoTugas.Dihapus;
import id.ruangawan.backend.tugas.DtoTugas.Riwayat;
import id.ruangawan.backend.tugas.DtoTugas.Tampilan;
import id.ruangawan.backend.web.KesalahanApi;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TugasService {
    private final TugasRepository tugas;
    private final PenggunaRepository pengguna;
    private final RiwayatSelesaiRepository riwayat;

    public TugasService(TugasRepository tugas, PenggunaRepository pengguna, RiwayatSelesaiRepository riwayat) {
        this.tugas = tugas;
        this.pengguna = pengguna;
        this.riwayat = riwayat;
    }

    @Transactional(readOnly = true)
    public List<Tampilan> daftar(long pemilik) {
        return tugas.findAllByPemilik_IdOrderBySelesaiAscTenggatAscDibuatPadaDescIdDesc(pemilik)
            .stream().map(Tampilan::dari).toList();
    }

    @Transactional(readOnly = true)
    public List<Riwayat> riwayat(long pemilik) {
        return riwayat.findAllByPemilikOrderByPertamaSelesaiPadaAsc(pemilik).stream().map(Riwayat::dari).toList();
    }

    @Transactional(readOnly = true)
    public Tampilan detail(long pemilik, long id) {
        return tugas.findByIdAndPemilik_Id(id, pemilik).map(Tampilan::dari).orElseThrow(TugasService::tidakAda);
    }

    @Transactional
    public Tampilan tambah(long pemilik, Detail isian) {
        periksaTenggat(isian.tenggat());
        var akun = pengguna.findById(pemilik)
            .orElseThrow(() -> new KesalahanApi(HttpStatus.UNAUTHORIZED, "Masuk kembali, ya."));
        var baru = new Tugas(akun, isian.judul(), isian.kategori(), isian.prioritas(), isian.tenggat());
        return Tampilan.dari(tugas.save(baru));
    }

    @Transactional
    public Tampilan edit(long pemilik, long id, Detail isian) {
        Tugas milik = milikUntukUbah(pemilik, id);
        periksaTenggat(isian.tenggat());
        milik.isiDetail(isian.judul(), isian.kategori(), isian.prioritas(), isian.tenggat());
        // Karena tugas dimuat dalam transaksi, JPA menyimpan perubahan secara otomatis.
        return Tampilan.dari(milik);
    }

    @Transactional
    public Tampilan centang(long pemilik, long id, boolean selesai) {
        Tugas milik = milikUntukUbah(pemilik, id);
        milik.tandai(selesai);
        Instant pertama = riwayat.findByTugasIdAndPemilik(id, pemilik)
            .map(RiwayatSelesai::getPertamaSelesaiPada).orElse(null);
        // Pencapaian ditulis sekali, dan disimpan dalam transaksi yang sama dengan centang.
        if (selesai && pertama == null) {
            pertama = milik.getSelesaiPada();
            riwayat.save(new RiwayatSelesai(id, pemilik, pertama));
        }
        return Tampilan.dari(milik, pertama);
    }

    @Transactional
    public void hapus(long pemilik, long id) {
        tugas.delete(milikUntukUbah(pemilik, id));
    }

    @Transactional
    public Dihapus hapusYangSelesai(long pemilik) {
        List<Tugas> selesai = tugas.findAllByPemilik_IdAndSelesaiTrueOrderByIdAsc(pemilik);
        tugas.deleteAllInBatch(selesai);
        return new Dihapus(selesai.stream().map(Tugas::getId).toList());
    }

    private Tugas milikUntukUbah(long pemilik, long id) {
        return tugas.findUntukUbahByIdAndPemilik_Id(id, pemilik).orElseThrow(TugasService::tidakAda);
    }

    private static KesalahanApi tidakAda() {
        // Respons sama untuk ID tidak ada dan ID milik akun lain.
        return new KesalahanApi(HttpStatus.NOT_FOUND, "Tugas tidak ditemukan.");
    }

    private void periksaTenggat(LocalDate tanggal) {
        if (tanggal != null && (tanggal.getYear() < 1900 || tanggal.getYear() > 9999)) {
            throw new KesalahanApi(HttpStatus.BAD_REQUEST, "Pilih tenggat antara tahun 1900 dan 9999.");
        }
    }
}
