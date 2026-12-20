package id.ruangawan.backend.akun;

import java.io.Serializable;
import java.security.Principal;

// Sesi menyimpan ID akun yang tetap, bukan nama login, kata sandi, atau hash.
public record PrincipalAwan(long id) implements Principal, Serializable {
    @Override
    public String getName() { return Long.toString(id); }
}
