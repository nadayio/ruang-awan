package id.ruangawan.backend.akun;

import id.ruangawan.backend.web.KesalahanApi;
import java.nio.ByteBuffer;
import java.util.Base64;
import org.springframework.http.HttpStatus;

final class FotoProfil {
    private static final String AWAL = "data:image/png;base64,";
    private static final long TANDA_PNG = 0x89504e470d0a1a0aL;
    private static final int IHDR = 0x49484452;
    private static final int SISI = 160;

    private FotoProfil() {}

    static void periksa(String foto) {
        if (foto == null) return;
        if (foto.startsWith(AWAL) && foto.length() <= 240_000) {
            try {
                // Browser sudah mengecilkan foto. Tolak URL luar, SVG, dan ukuran di luar batas.
                var byteFoto = ByteBuffer.wrap(Base64.getDecoder().decode(foto.substring(AWAL.length())));
                if (byteFoto.remaining() >= 45 && byteFoto.getLong() == TANDA_PNG
                    && byteFoto.getInt() == 13 && byteFoto.getInt() == IHDR
                    && byteFoto.getInt() == SISI && byteFoto.getInt() == SISI) return;
            } catch (IllegalArgumentException tidakValid) {
                // Tampilkan pesan yang sama jika base64-nya tidak valid.
            }
        }
        throw new KesalahanApi(HttpStatus.BAD_REQUEST, "Foto belum valid. Pilih lagi JPG, PNG, atau WebP dari formulir.", "foto");
    }
}
