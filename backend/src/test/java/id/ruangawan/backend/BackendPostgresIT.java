package id.ruangawan.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.ruangawan.backend.repository.PenggunaRepository;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

// Gunakan database terpisah. Test ini membuat akun sintetis, bukan menghapus data pengguna.
@SpringBootTest(properties = {
    "spring.datasource.url=${DATABASE_TEST_JDBC_URL:jdbc:postgresql://127.0.0.1:55432/ruang_awan_uji}"
})
@ActiveProfiles("lokal")
@AutoConfigureMockMvc
class BackendPostgresIT {
    @Autowired MockMvc web;
    @Autowired ObjectMapper json;
    @Autowired PenggunaRepository pengguna;
    @Autowired PasswordEncoder penyandi;

    private static final String SANDI = "Awan-uji-719!";

    @Test
    void alurAkunCrudDanPemisahanPemilikDiPostgreSql() throws Exception {
        web.perform(get("/api/kesehatan")).andExpect(status().isOk())
            .andExpect(jsonPath("$.database").value("tersambung"));
        web.perform(get("/api/tugas")).andExpect(status().isUnauthorized());
        web.perform(post("/api/akun/daftar").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isForbidden());

        String akhiran = UUID.randomUUID().toString().substring(0, 8);
        String a = "akun_a_" + akhiran;
        String b = "akun_b_" + akhiran;
        Client akunA = daftarDanMasuk(a);
        Client akunB = daftarDanMasuk(b);
        var tersimpan = pengguna.findByIdentitas(a).orElseThrow();
        assertThat(tersimpan.getHashSandi()).isNotEqualTo(SANDI);
        assertThat(penyandi.matches(SANDI, tersimpan.getHashSandi())).isTrue();

        web.perform(post("/api/tugas").session(akunA.sesi()).header(akunA.header(), akunA.token())
            .contentType(MediaType.APPLICATION_JSON).content("""
            {"judul":"   ","kategori":"KULIAH","prioritas":"TINGGI"}
            """)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.kolom.judul").exists());
        String detail = """
            {"judul":"Baca jurnal","kategori":"KULIAH","prioritas":"TINGGI","tenggat":"2027-01-08"}
            """;
        var dibuat = web.perform(post("/api/tugas").session(akunA.sesi()).header(akunA.header(), akunA.token())
            .contentType(MediaType.APPLICATION_JSON).content(detail)).andExpect(status().isCreated())
            .andExpect(jsonPath("$.selesai").value(false)).andReturn();
        long id = json.readTree(dibuat.getResponse().getContentAsString()).get("id").asLong();

        web.perform(get("/api/tugas").session(akunB.sesi())).andExpect(status().isOk()).andExpect(content().json("[]"));
        web.perform(get("/api/tugas/{id}", id).session(akunB.sesi())).andExpect(status().isNotFound());
        web.perform(put("/api/tugas/{id}", id).session(akunB.sesi()).header(akunB.header(), akunB.token())
            .contentType(MediaType.APPLICATION_JSON).content(detail)).andExpect(status().isNotFound());
        web.perform(delete("/api/tugas/{id}", id).session(akunB.sesi()).header(akunB.header(), akunB.token()))
            .andExpect(status().isNotFound());

        web.perform(patch("/api/tugas/{id}/status", id).session(akunA.sesi()).header(akunA.header(), akunA.token())
            .contentType(MediaType.APPLICATION_JSON).content("{\"selesai\":true}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.selesaiPada").exists());
        web.perform(put("/api/tugas/{id}", id).session(akunA.sesi()).header(akunA.header(), akunA.token())
            .contentType(MediaType.APPLICATION_JSON).content(detail.replace("Baca jurnal", "Rangkum jurnal")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.selesai").value(true));

        // Login yang sama di sesi lain mendapatkan data yang sama dari database.
        Client perangkatLain = masuk(a, siapkanToken(null));
        web.perform(get("/api/tugas").session(perangkatLain.sesi())).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].judul").value("Rangkum jurnal"));
        web.perform(delete("/api/tugas/{id}", id).session(akunA.sesi()).header(akunA.header(), akunA.token()))
            .andExpect(status().isNoContent());
        web.perform(get("/api/tugas").session(perangkatLain.sesi())).andExpect(content().json("[]"));
        web.perform(post("/api/akun/keluar").session(akunA.sesi()).header(akunA.header(), akunA.token()))
            .andExpect(status().isNoContent());
        assertThat(akunA.sesi().isInvalid()).isTrue();
    }

    @Test
    void salinSesiProfilDanRiwayatAntarPerangkat() throws Exception {
        web.perform(get("/api/akun/sesi").header("Origin", "null")).andExpect(status().isNoContent())
            .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        web.perform(get("/api.js")).andExpect(status().isOk());
        web.perform(get("/aset/font/press-start-2p.woff2").header("Origin", "null"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "*"));

        String akhiran = UUID.randomUUID().toString().substring(0, 8);
        String nama = "bukti_" + akhiran;
        String namaBaru = "bukti_baru_" + akhiran;
        Client akunA = daftarDanMasuk(nama);
        Client akunB = daftarDanMasuk("bukti_b_" + akhiran);
        long idA = pengguna.findByIdentitas(nama).orElseThrow().getId();
        long idB = pengguna.findByIdentitas("bukti_b_" + akhiran).orElseThrow().getId();
        try {
            String data = """
                {"judul":"Persiapan presentasi","kategori":"KULIAH","prioritas":"TINGGI","tenggat":null}
                """;
            // Uji pembatas pemilik dari sesi dengan dua akun sintetis, tanpa data orang lain.
            web.perform(post("/api/tugas").session(akunB.sesi()).header(akunB.header(), akunB.token())
                .header("X-Akun-Aktif", idA).contentType(MediaType.APPLICATION_JSON).content(data))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.kode").value("sesi-berubah"));
            web.perform(post("/api/akun/keluar").session(akunB.sesi()).header(akunB.header(), akunB.token())
                .header("X-Akun-Aktif", idA)).andExpect(status().isConflict());
            web.perform(get("/api/akun/saya").session(akunB.sesi())).andExpect(status().isOk());

            var dibuat = web.perform(post("/api/tugas").session(akunA.sesi()).header(akunA.header(), akunA.token())
                .header("X-Akun-Aktif", idA).contentType(MediaType.APPLICATION_JSON).content(data))
                .andExpect(status().isCreated()).andReturn();
            long id = json.readTree(dibuat.getResponse().getContentAsString()).get("id").asLong();
            String pertama = ubahStatus(akunA, id, true).get("pertamaSelesaiPada").asText();
            assertThat(ubahStatus(akunA, id, false).get("selesai").asBoolean()).isFalse();
            assertThat(java.time.Instant.parse(ubahStatus(akunA, id, true).get("pertamaSelesaiPada").asText()).toEpochMilli())
                .isEqualTo(java.time.Instant.parse(pertama).toEpochMilli());
            web.perform(delete("/api/tugas/selesai").session(akunB.sesi()).header(akunB.header(), akunB.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.idTugas").isEmpty());
            web.perform(delete("/api/tugas/selesai").session(akunA.sesi()).header(akunA.header(), akunA.token()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.idTugas[0]").value(id));

            web.perform(patch("/api/akun/preferensi").session(akunA.sesi()).header(akunA.header(), akunA.token())
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"tema":"malam","suara":{"aktif":false,"volume":35}}
                    """)).andExpect(status().isOk()).andExpect(jsonPath("$.tema").value("malam"));
            String profil = """
                {"identitas":"%s","namaTampilan":"Bulan Kecil","avatar":"mint","sandi":"%s"}
                """;
            web.perform(put("/api/akun/profil").session(akunA.sesi()).header(akunA.header(), akunA.token())
                .contentType(MediaType.APPLICATION_JSON).content(profil.formatted(namaBaru, "sandi-uji-salah")))
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.kode").value("sandi-profil"));
            web.perform(put("/api/akun/profil").session(akunA.sesi()).header(akunA.header(), akunA.token())
                .contentType(MediaType.APPLICATION_JSON).content(profil.formatted(namaBaru, SANDI)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(idA))
                .andExpect(jsonPath("$.identitas").value(namaBaru));
            assertThat(pengguna.findByIdentitas(nama)).isEmpty();
            Client perangkatLain = masuk(namaBaru, siapkanToken(null));
            web.perform(get("/api/akun/sesi").session(perangkatLain.sesi())).andExpect(status().isOk())
                .andExpect(jsonPath("$.akun.namaTampilan").value("Bulan Kecil"))
                .andExpect(jsonPath("$.akun.avatar").value("mint"))
                .andExpect(jsonPath("$.akun.suara.aktif").value(false))
                .andExpect(jsonPath("$.akun.suara.volume").value(35))
                .andExpect(jsonPath("$.akun.tema").value("malam"))
                .andExpect(jsonPath("$.tugas").isEmpty())
                .andExpect(jsonPath("$.riwayatSelesai.length()").value(1))
                .andExpect(jsonPath("$.riwayatSelesai[0].id").value(id));
            web.perform(get("/api/akun/sesi").session(akunB.sesi())).andExpect(status().isOk())
                .andExpect(jsonPath("$.akun.tema").value("peach"))
                .andExpect(jsonPath("$.riwayatSelesai").isEmpty());
        } finally {
            pengguna.deleteById(idA);
            pengguna.deleteById(idB);
        }
    }

    private JsonNode ubahStatus(Client klien, long id, boolean selesai) throws Exception {
        var hasil = web.perform(patch("/api/tugas/{id}/status", id).session(klien.sesi()).header(klien.header(), klien.token())
            .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("selesai", selesai))))
            .andExpect(status().isOk()).andReturn();
        return json.readTree(hasil.getResponse().getContentAsString());
    }

    private Client daftarDanMasuk(String nama) throws Exception {
        Client tamu = siapkanToken(null);
        String isi = kredensial(nama);
        web.perform(post("/api/akun/daftar").session(tamu.sesi()).header(tamu.header(), tamu.token())
            .contentType(MediaType.APPLICATION_JSON).content(isi))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.identitas").value(nama))
            .andExpect(jsonPath("$.hashSandi").doesNotExist());
        return masuk(nama, tamu);
    }

    private Client masuk(String nama, Client awal) throws Exception {
        var respons = web.perform(post("/api/akun/masuk").session(awal.sesi()).header(awal.header(), awal.token())
            .contentType(MediaType.APPLICATION_JSON).content(kredensial(nama)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.identitas").value(nama)).andReturn();
        return siapkanToken((MockHttpSession) respons.getRequest().getSession(false));
    }

    private Client siapkanToken(MockHttpSession sesi) throws Exception {
        var permintaan = get("/api/akun/csrf");
        if (sesi != null) permintaan.session(sesi);
        var hasil = web.perform(permintaan).andExpect(status().isOk()).andReturn();
        JsonNode token = json.readTree(hasil.getResponse().getContentAsString());
        return new Client((MockHttpSession) hasil.getRequest().getSession(false),
            token.get("header").asText(), token.get("token").asText());
    }

    private String kredensial(String nama) throws Exception {
        return json.writeValueAsString(Map.of("identitas", nama, "sandi", SANDI));
    }

    private record Client(MockHttpSession sesi, String header, String token) {}
}
