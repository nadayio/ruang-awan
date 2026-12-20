package id.ruangawan.backend.akun;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class Identitas {
    private static final Pattern NAMA = Pattern.compile("[\\p{L}\\p{N}._-]{3,32}");
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");

    private Identitas() {}

    public static String normalisasi(String masukan) {
        if (masukan == null) return "";
        return Normalizer.normalize(masukan.strip(), Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }

    public static boolean sah(String nilai) {
        return nilai.length() <= 64 && (nilai.contains("@") ? EMAIL : NAMA).matcher(nilai).matches();
    }
}
