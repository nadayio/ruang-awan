package id.ruangawan.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Entity
@Table(name = "tugas")
public class Tugas {
    public enum Kategori { KULIAH, ORGANISASI, PRIBADI }
    public enum Prioritas { TINGGI, SEDANG, RENDAH }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Banyak tugas bisa punya satu pemilik. Pemilik diisi dari sesi, bukan dari JSON.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pengguna_id", nullable = false, updatable = false)
    private Pengguna pemilik;

    @Column(nullable = false, length = 60)
    private String judul;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Kategori kategori;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Prioritas prioritas;

    private LocalDate tenggat;

    @Column(nullable = false)
    private boolean selesai;

    @Column(name = "dibuat_pada", nullable = false, updatable = false)
    private Instant dibuatPada;

    @Column(name = "selesai_pada")
    private Instant selesaiPada;

    protected Tugas() {}

    public Tugas(Pengguna pemilik, String judul, Kategori kategori, Prioritas prioritas, LocalDate tenggat) {
        this.pemilik = pemilik;
        this.dibuatPada = Instant.now();
        isiDetail(judul, kategori, prioritas, tenggat);
    }

    public void isiDetail(String judul, Kategori kategori, Prioritas prioritas, LocalDate tenggat) {
        this.judul = judul.strip();
        this.kategori = kategori;
        this.prioritas = prioritas;
        this.tenggat = tenggat;
    }

    public void tandai(boolean selesai) {
        if (this.selesai == selesai) return;
        this.selesai = selesai;
        this.selesaiPada = selesai ? Instant.now().truncatedTo(ChronoUnit.MICROS) : null;
    }

    public Long getId() { return id; }
    public String getJudul() { return judul; }
    public Kategori getKategori() { return kategori; }
    public Prioritas getPrioritas() { return prioritas; }
    public LocalDate getTenggat() { return tenggat; }
    public boolean isSelesai() { return selesai; }
    public Instant getDibuatPada() { return dibuatPada; }
    public Instant getSelesaiPada() { return selesaiPada; }
}
