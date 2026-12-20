package id.ruangawan.backend.repository;

import id.ruangawan.backend.model.RiwayatSelesai;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RiwayatSelesaiRepository extends JpaRepository<RiwayatSelesai, Long> {
    Optional<RiwayatSelesai> findByTugasIdAndPemilik(long tugasId, long pemilik);
    List<RiwayatSelesai> findAllByPemilikOrderByPertamaSelesaiPadaAsc(long pemilik);
}
