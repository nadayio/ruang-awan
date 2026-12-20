package id.ruangawan.backend.tugas;

import id.ruangawan.backend.model.RiwayatSelesai;
import id.ruangawan.backend.model.Tugas;
import id.ruangawan.backend.model.Tugas.Kategori;
import id.ruangawan.backend.model.Tugas.Prioritas;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class DtoTugas {
    private DtoTugas() {}

    public record Detail(
        @NotBlank(message = "Tulis judul tugasnya dulu.") @Size(max = 60, message = "Judul maksimal 60 karakter.") String judul,
        @NotNull(message = "Pilih kategori.") Kategori kategori,
        @NotNull(message = "Pilih prioritas.") Prioritas prioritas,
        LocalDate tenggat
    ) {}

    public record Status(@NotNull(message = "Isi status selesai.") Boolean selesai) {}

    public record Riwayat(long id, Instant pertamaSelesaiPada) {
        static Riwayat dari(RiwayatSelesai data) {
            return new Riwayat(data.getTugasId(), data.getPertamaSelesaiPada());
        }
    }

    public record Dihapus(List<Long> idTugas) {}

    public record Tampilan(long id, String judul, Kategori kategori, Prioritas prioritas, LocalDate tenggat,
                           boolean selesai, Instant dibuatPada, Instant selesaiPada, Instant pertamaSelesaiPada) {
        static Tampilan dari(Tugas tugas) { return dari(tugas, null); }

        static Tampilan dari(Tugas tugas, Instant pertamaSelesaiPada) {
            return new Tampilan(tugas.getId(), tugas.getJudul(), tugas.getKategori(), tugas.getPrioritas(),
                tugas.getTenggat(), tugas.isSelesai(), tugas.getDibuatPada(), tugas.getSelesaiPada(), pertamaSelesaiPada);
        }
    }
}
