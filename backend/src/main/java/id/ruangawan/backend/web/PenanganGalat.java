package id.ruangawan.backend.web;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class PenanganGalat {
    @ExceptionHandler(KesalahanApi.class)
    public ResponseEntity<Map<String, String>> aturan(KesalahanApi galat) {
        return ResponseEntity.status(galat.getStatus())
            .body(Map.of("pesan", galat.getMessage(), "kode", galat.getKode()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validasi(MethodArgumentNotValidException galat) {
        var kolom = new LinkedHashMap<String, String>();
        galat.getBindingResult().getFieldErrors().forEach(e -> kolom.putIfAbsent(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(Map.of("pesan", "Cek lagi isianmu, ya.", "kolom", kolom));
    }

    @ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class })
    public ResponseEntity<Map<String, String>> format() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("pesan", "Format data tidak dikenali."));
    }
}
