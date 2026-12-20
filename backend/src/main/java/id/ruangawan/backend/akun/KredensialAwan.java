package id.ruangawan.backend.akun;

import id.ruangawan.backend.model.Pengguna;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

// ID tetap mengikuti kredensial yang benar-benar diperiksa, walau nama login berubah.
final class KredensialAwan extends User {
    private final long id;

    KredensialAwan(Pengguna akun) {
        super(akun.getIdentitas(), akun.getHashSandi(), AuthorityUtils.createAuthorityList("ROLE_PENGGUNA"));
        this.id = akun.getId();
    }

    long id() { return id; }
}
