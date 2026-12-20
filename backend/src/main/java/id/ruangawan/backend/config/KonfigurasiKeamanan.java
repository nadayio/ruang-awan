package id.ruangawan.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import id.ruangawan.backend.akun.AkunService;
import id.ruangawan.backend.akun.PrincipalAwan;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.LogoutFilter;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.csrf.InvalidCsrfTokenException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
public class KonfigurasiKeamanan {
    private static final String[] ASET = {"/", "/index.html", "/gaya.css", "/api.js", "/aplikasi.js", "/suara.js", "/aset/**"};

    @Bean
    PasswordEncoder penyandi() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    AuthenticationManager pemeriksaAkun(AkunService akun, PasswordEncoder penyandi) {
        var pencocok = new DaoAuthenticationProvider(akun);
        pencocok.setPasswordEncoder(penyandi);
        return new ProviderManager(pencocok);
    }

    @Bean
    HttpSessionSecurityContextRepository penyimpanSesi() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository penyimpanCsrf() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    SessionAuthenticationStrategy setelahMasuk(CsrfTokenRepository csrf) {
        return new CompositeSessionAuthenticationStrategy(List.of(
            new ChangeSessionIdAuthenticationStrategy(), new CsrfAuthenticationStrategy(csrf)));
    }

    @Bean
    SecurityFilterChain aturan(HttpSecurity http, HttpSessionSecurityContextRepository sesi,
                               CsrfTokenRepository csrf, ObjectMapper json,
                               @Value("${ruang-awan.pratinjau:false}") boolean pratinjau) throws Exception {
        return http
            .securityContext(ctx -> ctx.securityContextRepository(sesi))
            .csrf(cs -> cs.csrfTokenRepository(csrf))
            .requestCache(cache -> cache.disable())
            .headers(h -> {
                // Izinkan bingkai hanya pada preview lokal yang diminta. Situs biasa menolaknya.
                if (pratinjau) h.frameOptions(f -> f.disable());
                h.contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
                    + "object-src 'none'; base-uri 'none'; form-action 'none'"
                    + (pratinjau ? "" : "; frame-ancestors 'none'")));
            })
            .authorizeHttpRequests(izin -> izin
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET, ASET).permitAll()
                .requestMatchers(HttpMethod.HEAD, ASET).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/kesehatan", "/api/akun/csrf", "/api/akun/sesi").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/akun/daftar", "/api/akun/masuk").permitAll()
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(galat -> galat
                .authenticationEntryPoint((req, res, e) -> pesan(res, json, 401, "Masuk dulu, ya.", "sesi-berakhir"))
                .accessDeniedHandler((req, res, e) -> {
                    boolean tokenKeliru = e instanceof MissingCsrfTokenException || e instanceof InvalidCsrfTokenException;
                    pesan(res, json, 403, tokenKeliru ? "Token keamanan sudah tidak berlaku." : "Akses tidak diizinkan.",
                        tokenKeliru ? "csrf" : "ditolak");
                }))
            .addFilterBefore(new CocokkanSesi(json), LogoutFilter.class)
            .logout(keluar -> keluar.logoutUrl("/api/akun/keluar").deleteCookies("SESI_AWAN")
                .logoutSuccessHandler((req, res, auth) -> res.setStatus(204)))
            .build();
    }

    // Cookie dibagi antartab. Hindari menulis ke akun B dari halaman lama yang masih menampilkan akun A.
    // Header hanya pengecekan; pemilik tetap ditentukan dari sesi, bukan dari header atau JSON.
    private static class CocokkanSesi extends OncePerRequestFilter {
        private final ObjectMapper json;

        CocokkanSesi(ObjectMapper json) { this.json = json; }

        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
            String akunTampilan = req.getHeader("X-Akun-Aktif");
            if (akunTampilan != null && req.getRequestURI().startsWith(req.getContextPath() + "/api/")) {
                var auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth == null || !(auth.getPrincipal() instanceof PrincipalAwan akun)) {
                    pesan(res, json, 401, "Sesi berakhir. Masuk lagi, ya.", "sesi-berakhir");
                    return;
                }
                if (!akun.getName().equals(akunTampilan)) {
                    pesan(res, json, 409, "Akun aktif sudah berubah. Buka ulang ruangmu, ya.", "sesi-berubah");
                    return;
                }
            }
            chain.doFilter(req, res);
        }
    }

    private static void pesan(HttpServletResponse res, ObjectMapper json, int status, String pesan, String kode) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        json.writeValue(res.getOutputStream(), Map.of("pesan", pesan, "kode", kode));
    }
}
