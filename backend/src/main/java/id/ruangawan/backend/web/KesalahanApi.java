package id.ruangawan.backend.web;

import org.springframework.http.HttpStatus;

public class KesalahanApi extends RuntimeException {
    private final HttpStatus status;
    private final String kode;

    public KesalahanApi(HttpStatus status, String pesan) {
        this(status, pesan, "");
    }

    public KesalahanApi(HttpStatus status, String pesan, String kode) {
        super(pesan);
        this.status = status;
        this.kode = kode;
    }

    public HttpStatus getStatus() { return status; }
    public String getKode() { return kode; }
}
