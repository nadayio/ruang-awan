package id.ruangawan.backend.akun;

import id.ruangawan.backend.tugas.DtoTugas.Riwayat;
import id.ruangawan.backend.tugas.DtoTugas.Tampilan;
import id.ruangawan.backend.tugas.TugasService;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SesiService {
    private final AkunService akun;
    private final TugasService tugas;

    public SesiService(AkunService akun, TugasService tugas) {
        this.akun = akun;
        this.tugas = tugas;
    }

    public record IsiRuang(DtoAkun.Profil akun, List<Tampilan> tugas, List<Riwayat> riwayatSelesai) {}

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public IsiRuang isiRuang(long id) {
        // Satu pembacaan untuk profil, tugas, dan riwayat dari akun yang sama.
        return new IsiRuang(akun.profil(id), tugas.daftar(id), tugas.riwayat(id));
    }
}
