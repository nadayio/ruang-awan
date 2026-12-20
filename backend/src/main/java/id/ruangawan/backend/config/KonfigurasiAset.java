package id.ruangawan.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class KonfigurasiAset implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry cors) {
        // Font publik tetap terbaca di bingkai preview yang asalnya anonim. API tidak dibuka ke lintas situs.
        cors.addMapping("/aset/font/*.woff2").allowedOrigins("*").allowedMethods("GET", "HEAD");
    }
}
