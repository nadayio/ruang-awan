package id.ruangawan.backend.akun;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;

class IdentitasTest {
    @Test
    void rapikanIdentitasDanTerimaDuaBentukLogin() {
        assertThat(Identitas.normalisasi("  TeMan_Awan  ")).isEqualTo("teman_awan");
        assertThat(Identitas.sah("teman_awan")).isTrue();
        assertThat(Identitas.sah("awan@contoh.test")).isTrue();
        assertThat(Identitas.sah("tidak sah")).isFalse();
        assertThat(Identitas.sah("awan@contoh")).isFalse();
    }
}
