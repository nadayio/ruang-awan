package id.ruangawan.backend.web;

import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class KesehatanController {
    private final JdbcTemplate database;

    public KesehatanController(JdbcTemplate database) {
        this.database = database;
    }

    @GetMapping("/api/kesehatan")
    public ResponseEntity<Map<String, String>> periksa() {
        try {
            // Jalankan kueri sungguhan, bukan hanya mengecek apakah web server hidup.
            database.queryForObject("select 1", Integer.class);
            return ResponseEntity.ok(Map.of("aplikasi", "Ruang Awan", "status", "siap", "database", "tersambung"));
        } catch (DataAccessException gagal) {
            return ResponseEntity.status(503).body(Map.of("status", "belum siap", "database", "tidak tersedia"));
        }
    }
}
