package id.ruangawan.backend.akun;

import id.ruangawan.backend.akun.DtoAkun.Daftar;
import id.ruangawan.backend.akun.DtoAkun.Preferensi;
import id.ruangawan.backend.akun.DtoAkun.Profil;
import id.ruangawan.backend.akun.DtoAkun.SuntingProfil;
import id.ruangawan.backend.model.Pengguna;
import id.ruangawan.backend.repository.PenggunaRepository;
import id.ruangawan.backend.web.KesalahanApi;
import java.text.Normalizer;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AkunService implements UserDetailsService {
    private final PenggunaRepository pengguna;
    private final PasswordEncoder penyandi;

    public AkunService(PenggunaRepository pengguna, PasswordEncoder penyandi) {
        this.pengguna = pengguna;
        this.penyandi = penyandi;
    }

    @Transactional
    public Profil daftar(Daftar isian) {
        String identitas = identitasBaru(isian.identitas());
        if (pengguna.existsByIdentitas(identitas)) throw identitasTerpakai();
        String nama = isian.identitas().strip().split("@", 2)[0];
        var akun = new Pengguna(identitas, nama, penyandi.encode(isian.sandi()));
        if (isian.suara() != null) akun.aturSuara(isian.suara().aktif(), isian.suara().volume());
        try {
            return Profil.dari(pengguna.saveAndFlush(akun));
        } catch (DataIntegrityViolationException bentrok) {
            // Batas unik database juga melindungi bila dua pendaftaran tiba bersamaan.
            throw identitasTerpakai();
        }
    }

    @Transactional(readOnly = true)
    public Profil profil(long id) {
        return pengguna.findById(id).map(Profil::dari).orElseThrow(AkunService::sesiBerakhir);
    }

    @Transactional
    public Profil ubahProfil(long id, SuntingProfil isian) {
        var akun = pengguna.findUntukUbahById(id).orElseThrow(AkunService::sesiBerakhir);
        String identitas = identitasBaru(isian.identitas());
        String nama = Normalizer.normalize(isian.namaTampilan().strip(), Normalizer.Form.NFC);
        if (nama.length() < 2 || nama.length() > 64) {
            throw new KesalahanApi(HttpStatus.BAD_REQUEST, "Nama tampilan perlu 2–64 karakter.");
        }
        if (!identitas.equals(akun.getIdentitas())) {
            if (isian.sandi() == null || !penyandi.matches(isian.sandi(), akun.getHashSandi())) {
                throw new KesalahanApi(HttpStatus.UNPROCESSABLE_ENTITY, "Kata sandi saat ini belum cocok.", "sandi-profil");
            }
            if (pengguna.existsByIdentitas(identitas)) throw identitasTerpakai();
        }
        FotoProfil.periksa(isian.foto());
        akun.ubahProfil(identitas, nama, isian.avatar(), isian.foto());
        try {
            pengguna.flush();
        } catch (DataIntegrityViolationException bentrok) {
            throw identitasTerpakai();
        }
        return Profil.dari(akun);
    }

    @Transactional
    public Profil ubahPreferensi(long id, Preferensi isian) {
        var akun = pengguna.findUntukUbahById(id).orElseThrow(AkunService::sesiBerakhir);
        if (isian.tema() != null) akun.aturTema(isian.tema());
        if (isian.suara() != null) akun.aturSuara(isian.suara().aktif(), isian.suara().volume());
        return Profil.dari(akun);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String nama) {
        return pengguna.findByIdentitas(Identitas.normalisasi(nama)).map(KredensialAwan::new)
            .orElseThrow(() -> new UsernameNotFoundException("Akun tidak ditemukan."));
    }

    private static String identitasBaru(String masukan) {
        String identitas = Identitas.normalisasi(masukan);
        if (!Identitas.sah(identitas)) {
            throw new KesalahanApi(HttpStatus.BAD_REQUEST,
                "Email belum valid, atau nama pengguna bukan 3–32 karakter yang diizinkan.", "identitas");
        }
        return identitas;
    }

    private static KesalahanApi sesiBerakhir() {
        return new KesalahanApi(HttpStatus.UNAUTHORIZED, "Sesi tidak berlaku. Masuk kembali, ya.");
    }

    private static KesalahanApi identitasTerpakai() {
        return new KesalahanApi(HttpStatus.CONFLICT, "Identitas ini sudah dipakai. Coba nama lain atau masuk.", "identitas-terpakai");
    }
}
