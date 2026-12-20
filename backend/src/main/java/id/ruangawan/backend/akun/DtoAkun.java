package id.ruangawan.backend.akun;

import id.ruangawan.backend.model.Pengguna;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class DtoAkun {
    private DtoAkun() {}

    public record Daftar(
        @NotBlank(message = "Isi email atau nama pengguna.") @Size(max = 64, message = "Maksimal 64 karakter.") String identitas,
        @NotBlank(message = "Isi kata sandi.") @Size(min = 6, max = 128, message = "Gunakan 6–128 karakter.") String sandi,
        @Valid Suara suara
    ) {}

    public record Masuk(
        @NotBlank(message = "Isi email atau nama pengguna.") @Size(max = 64, message = "Maksimal 64 karakter.") String identitas,
        @NotBlank(message = "Isi kata sandi.") @Size(max = 128, message = "Maksimal 128 karakter.") String sandi
    ) {}

    public record Suara(
        @NotNull(message = "Tentukan apakah suara aktif.") Boolean aktif,
        @NotNull @Min(0) @Max(100) Integer volume
    ) {}

    public record SuntingProfil(
        @NotBlank @Size(min = 2, max = 64, message = "Nama tampilan perlu 2–64 karakter.") String namaTampilan,
        @NotBlank @Size(max = 64) String identitas,
        @NotBlank @Pattern(regexp = "awan|persik|mint|lavender", message = "Pilih avatar yang tersedia.") String avatar,
        @Size(max = 240_000, message = "Foto terlalu besar.") String foto,
        @Size(max = 128) String sandi
    ) {}

    public record Preferensi(
        @Pattern(regexp = "peach|mint|lavender|malam", message = "Pilih tema yang tersedia.") String tema,
        @Valid Suara suara
    ) {}

    // Hanya kolom yang boleh dilihat pemilik. Hash sandi tidak dikirim ke browser.
    public record Profil(long id, String identitas, String namaTampilan, Instant bergabungPada,
                         String tema, String avatar, String foto, Suara suara) {
        static Profil dari(Pengguna akun) {
            return new Profil(akun.getId(), akun.getIdentitas(), akun.getNamaTampilan(), akun.getBergabungPada(),
                akun.getTema(), akun.getAvatar(), akun.getFoto(), new Suara(akun.isSuaraAktif(), akun.getVolumeSuara()));
        }
    }
}
