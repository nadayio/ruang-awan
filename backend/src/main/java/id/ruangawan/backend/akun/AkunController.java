package id.ruangawan.backend.akun;

import id.ruangawan.backend.akun.DtoAkun.Daftar;
import id.ruangawan.backend.akun.DtoAkun.Masuk;
import id.ruangawan.backend.akun.DtoAkun.Preferensi;
import id.ruangawan.backend.akun.DtoAkun.Profil;
import id.ruangawan.backend.akun.DtoAkun.SuntingProfil;
import id.ruangawan.backend.web.KesalahanApi;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/akun")
public class AkunController {
    private final AkunService akun;
    private final AuthenticationManager pemeriksa;
    private final SessionAuthenticationStrategy strategiSesi;
    private final HttpSessionSecurityContextRepository penyimpanSesi;

    public AkunController(AkunService akun, AuthenticationManager pemeriksa, SessionAuthenticationStrategy strategiSesi,
                          HttpSessionSecurityContextRepository penyimpanSesi) {
        this.akun = akun;
        this.pemeriksa = pemeriksa;
        this.strategiSesi = strategiSesi;
        this.penyimpanSesi = penyimpanSesi;
    }

    @GetMapping("/csrf")
    public Map<String, String> token(CsrfToken token) {
        // Browser mengirim token ini kembali di header untuk POST, PUT, PATCH, dan DELETE.
        return Map.of("header", token.getHeaderName(), "token", token.getToken());
    }

    @PostMapping("/daftar")
    @ResponseStatus(HttpStatus.CREATED)
    public Profil daftar(@Valid @RequestBody Daftar isian) {
        return akun.daftar(isian);
    }

    @PostMapping("/masuk")
    public Profil masuk(@Valid @RequestBody Masuk isian, HttpServletRequest req, HttpServletResponse res) {
        try {
            Authentication cocok = pemeriksa.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(
                Identitas.normalisasi(isian.identitas()), isian.sandi()));
            var id = new PrincipalAwan(((KredensialAwan) cocok.getPrincipal()).id());
            var profil = akun.profil(id.id());
            Authentication sesi = UsernamePasswordAuthenticationToken.authenticated(id, null, cocok.getAuthorities());
            strategiSesi.onAuthentication(sesi, req, res);
            var konteks = SecurityContextHolder.createEmptyContext();
            konteks.setAuthentication(sesi);
            SecurityContextHolder.setContext(konteks);
            penyimpanSesi.saveContext(konteks, req, res);
            return profil;
        } catch (AuthenticationException gagal) {
            throw new KesalahanApi(HttpStatus.UNAUTHORIZED, "Email, nama pengguna, atau kata sandinya belum cocok.", "login-gagal");
        }
    }

    @GetMapping("/saya")
    public Profil saya(@AuthenticationPrincipal PrincipalAwan sesi) {
        return akun.profil(sesi.id());
    }

    @PutMapping("/profil")
    public Profil profil(@AuthenticationPrincipal PrincipalAwan sesi, @Valid @RequestBody SuntingProfil isian) {
        return akun.ubahProfil(sesi.id(), isian);
    }

    @PatchMapping("/preferensi")
    public Profil preferensi(@AuthenticationPrincipal PrincipalAwan sesi, @Valid @RequestBody Preferensi isian) {
        return akun.ubahPreferensi(sesi.id(), isian);
    }
}
