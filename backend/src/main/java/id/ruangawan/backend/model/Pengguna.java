package id.ruangawan.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "pengguna")
public class Pengguna {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String identitas;

    @Column(name = "nama_tampilan", nullable = false, length = 64)
    private String namaTampilan;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String hashSandi;

    @Column(name = "bergabung_pada", nullable = false, updatable = false)
    private Instant bergabungPada;

    @Column(nullable = false, length = 16)
    private String tema = "peach";

    @Column(nullable = false, length = 16)
    private String avatar = "awan";

    @Column(length = 240_000)
    private String foto;

    @Column(name = "suara_aktif", nullable = false)
    private boolean suaraAktif = true;

    @Column(name = "volume_suara", nullable = false)
    private int volumeSuara = 55;

    protected Pengguna() {} // Hibernate memerlukan konstruktor tanpa argumen.

    public Pengguna(String identitas, String namaTampilan, String hashSandi) {
        this.identitas = identitas;
        this.namaTampilan = namaTampilan;
        this.hashSandi = hashSandi;
        this.bergabungPada = Instant.now();
    }

    public void ubahProfil(String identitas, String namaTampilan, String avatar, String foto) {
        this.identitas = identitas;
        this.namaTampilan = namaTampilan;
        this.avatar = avatar;
        this.foto = foto;
    }

    public void aturTema(String tema) { this.tema = tema; }

    public void aturSuara(boolean aktif, int volume) {
        this.suaraAktif = aktif;
        this.volumeSuara = volume;
    }

    public String getTema() { return tema; }
    public String getAvatar() { return avatar; }
    public String getFoto() { return foto; }
    public boolean isSuaraAktif() { return suaraAktif; }
    public int getVolumeSuara() { return volumeSuara; }
    public Long getId() { return id; }
    public String getIdentitas() { return identitas; }
    public String getNamaTampilan() { return namaTampilan; }
    public String getHashSandi() { return hashSandi; }
    public Instant getBergabungPada() { return bergabungPada; }
}
