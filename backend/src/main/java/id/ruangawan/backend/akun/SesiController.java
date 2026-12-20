package id.ruangawan.backend.akun;

import id.ruangawan.backend.akun.SesiService.IsiRuang;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SesiController {
    private final SesiService sesi;

    public SesiController(SesiService sesi) { this.sesi = sesi; }

    @GetMapping("/api/akun/sesi")
    public ResponseEntity<IsiRuang> baca(@AuthenticationPrincipal PrincipalAwan pengguna) {
        if (pengguna == null) return ResponseEntity.noContent().build();
        return ResponseEntity.ok(sesi.isiRuang(pengguna.id()));
    }
}
