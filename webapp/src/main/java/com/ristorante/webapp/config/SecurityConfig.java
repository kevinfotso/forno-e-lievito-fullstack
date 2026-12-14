package com.ristorante.webapp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.http.HttpMethod;
import org.springframework.util.StringUtils;

import jakarta.servlet.http.Cookie;
import java.util.Arrays;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        CookieCsrfTokenRepository csrfTokenRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfTokenRepository.setCookieName("__Host-ristorante_csrf");
        csrfTokenRepository.setCookiePath("/");
        csrfTokenRepository.setCookieCustomizer(
                cookie -> cookie.secure(true).httpOnly(true).sameSite("Strict"));

        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/categorie", "/api/categorie/**",
                                "/api/prodotti", "/api/prodotti/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/prenotazioni/tavoli-occupati").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/prenotazioni", "/api/prenotazioni/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/prenotazioni", "/api/prenotazioni/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/prenotazioni", "/api/prenotazioni/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/prenotazioni", "/api/prenotazioni/**",
                                "/api/contatti").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/chat", "/api/chat/stream",
                                "/api/chat/with-file").permitAll()
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/categorie", "/api/prodotti").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/categorie/**", "/api/prodotti/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/categorie/**", "/api/prodotti/**").hasRole("ADMIN")
                        .requestMatchers("/actuator/health").permitAll()
                        .anyRequest().authenticated())
                .httpBasic(AbstractHttpConfigurer::disable)
                .oauth2ResourceServer(resourceServer -> resourceServer
                        .bearerTokenResolver(bearerTokenResolver())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))
                .build();
    }

    @Bean
    BearerTokenResolver bearerTokenResolver() {
        DefaultBearerTokenResolver headerTokenResolver = new DefaultBearerTokenResolver();
        return request -> {
            String headerToken = headerTokenResolver.resolve(request);
            if (StringUtils.hasText(headerToken)) {
                return headerToken;
            }

            Cookie[] cookies = request.getCookies();
            if (cookies == null) {
                return null;
            }

            return Arrays.stream(cookies)
                    .filter(cookie -> JwtCookie.NAME.equals(cookie.getName()))
                    .map(Cookie::getValue)
                    .filter(StringUtils::hasText)
                    .findFirst()
                    .orElse(null);
        };
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authoritiesConverter = new JwtGrantedAuthoritiesConverter();
        authoritiesConverter.setAuthoritiesClaimName("roles");
        authoritiesConverter.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);
        return converter;
    }

    @Bean
    UserDetailsService userDetailsService(
            @Value("${app.admin.username:}") String username,
            @Value("${app.admin.password:}") String password,
            PasswordEncoder passwordEncoder) {
        if (!StringUtils.hasText(username) || !StringUtils.hasText(password) || password.length() < 12) {
            throw new IllegalStateException(
                    "Configure ADMIN_USERNAME and ADMIN_PASSWORD (at least 12 characters) before starting the application.");
        }

        return new InMemoryUserDetailsManager(User.withUsername(username)
                .password(passwordEncoder.encode(password))
                .roles("ADMIN")
                .build());
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
