package id.ruangawan.backend.repository;

import id.ruangawan.backend.model.Pengguna;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface PenggunaRepository extends JpaRepository<Pengguna, Long> {
    Optional<Pengguna> findByIdentitas(String identitas);
    boolean existsByIdentitas(String identitas);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Pengguna> findUntukUbahById(long id);
}
