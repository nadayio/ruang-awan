package id.ruangawan.backend.repository;

import id.ruangawan.backend.model.Tugas;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface TugasRepository extends JpaRepository<Tugas, Long> {
    // Semua operasi daftar, detail, dan mutasi pada tugas dibatasi ke pemiliknya.
    List<Tugas> findAllByPemilik_IdOrderBySelesaiAscTenggatAscDibuatPadaDescIdDesc(long pemilik);
    Optional<Tugas> findByIdAndPemilik_Id(long id, long pemilik);

    // Kunci baris saat menulis, supaya dua perangkat tidak menimpa status satu sama lain.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Tugas> findUntukUbahByIdAndPemilik_Id(long id, long pemilik);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Tugas> findAllByPemilik_IdAndSelesaiTrueOrderByIdAsc(long pemilik);
}
