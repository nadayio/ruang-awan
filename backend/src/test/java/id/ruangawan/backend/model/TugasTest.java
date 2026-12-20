package id.ruangawan.backend.model;

import static org.assertj.core.api.Assertions.assertThat;
import id.ruangawan.backend.model.Tugas.Kategori;
import id.ruangawan.backend.model.Tugas.Prioritas;
import org.junit.jupiter.api.Test;

class TugasTest {
    @Test
    void centangDanBukaKembaliMengaturWaktuPenyelesaian() {
        var akun = new Pengguna("awan", "Awan", "hash-khusus-unit-test");
        var tugas = new Tugas(akun, "  Baca materi  ", Kategori.KULIAH, Prioritas.TINGGI, null);
        assertThat(tugas.getJudul()).isEqualTo("Baca materi");
        assertThat(tugas.isSelesai()).isFalse();
        assertThat(tugas.getSelesaiPada()).isNull();

        tugas.tandai(true);
        var pertama = tugas.getSelesaiPada();
        assertThat(tugas.isSelesai()).isTrue();
        assertThat(pertama).isNotNull();
        tugas.tandai(true);
        assertThat(tugas.getSelesaiPada()).isEqualTo(pertama);

        tugas.tandai(false);
        assertThat(tugas.isSelesai()).isFalse();
        assertThat(tugas.getSelesaiPada()).isNull();
    }
}
