package id.ruangawan.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "riwayat_selesai")
public class RiwayatSelesai {
    // Simpan ID saja, supaya riwayat tidak ikut hilang saat tugas dihapus.
    @Id
    @Column(name = "tugas_id")
    private Long tugasId;

    @Column(name = "pengguna_id", nullable = false, updatable = false)
    private long pemilik;

    @Column(name = "pertama_selesai_pada", nullable = false, updatable = false)
    private Instant pertamaSelesaiPada;

    protected RiwayatSelesai() {}

    public RiwayatSelesai(long tugasId, long pemilik, Instant pertamaSelesaiPada) {
        this.tugasId = tugasId;
        this.pemilik = pemilik;
        this.pertamaSelesaiPada = pertamaSelesaiPada;
    }

    public long getTugasId() { return tugasId; }
    public Instant getPertamaSelesaiPada() { return pertamaSelesaiPada; }
}
