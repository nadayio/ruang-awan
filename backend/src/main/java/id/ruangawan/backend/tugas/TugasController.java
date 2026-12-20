package id.ruangawan.backend.tugas;

import id.ruangawan.backend.akun.PrincipalAwan;
import id.ruangawan.backend.tugas.DtoTugas.Detail;
import id.ruangawan.backend.tugas.DtoTugas.Dihapus;
import id.ruangawan.backend.tugas.DtoTugas.Status;
import id.ruangawan.backend.tugas.DtoTugas.Tampilan;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tugas")
public class TugasController {
    private final TugasService tugas;

    public TugasController(TugasService tugas) { this.tugas = tugas; }

    @GetMapping
    public List<Tampilan> daftar(@AuthenticationPrincipal PrincipalAwan sesi) {
        return tugas.daftar(sesi.id());
    }

    @GetMapping("/{id}")
    public Tampilan detail(@AuthenticationPrincipal PrincipalAwan sesi, @PathVariable long id) {
        return tugas.detail(sesi.id(), id);
    }

    @PostMapping
    public ResponseEntity<Tampilan> tambah(@AuthenticationPrincipal PrincipalAwan sesi, @Valid @RequestBody Detail isian) {
        var baru = tugas.tambah(sesi.id(), isian);
        return ResponseEntity.created(URI.create("/api/tugas/" + baru.id())).body(baru);
    }

    @PutMapping("/{id}")
    public Tampilan edit(@AuthenticationPrincipal PrincipalAwan sesi, @PathVariable long id, @Valid @RequestBody Detail isian) {
        return tugas.edit(sesi.id(), id, isian);
    }

    @PatchMapping("/{id}/status")
    public Tampilan centang(@AuthenticationPrincipal PrincipalAwan sesi, @PathVariable long id, @Valid @RequestBody Status isian) {
        return tugas.centang(sesi.id(), id, isian.selesai());
    }

    @DeleteMapping("/selesai")
    public Dihapus hapusYangSelesai(@AuthenticationPrincipal PrincipalAwan sesi) {
        return tugas.hapusYangSelesai(sesi.id());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> hapus(@AuthenticationPrincipal PrincipalAwan sesi, @PathVariable long id) {
        tugas.hapus(sesi.id(), id);
        return ResponseEntity.noContent().build();
    }
}
