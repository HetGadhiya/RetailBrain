package com.retailbrain.config;

import com.retailbrain.entity.AppUser;
import com.retailbrain.repository.AppUserRepository;
import com.retailbrain.security.CustomUserDetailsService;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private static final String[] AUTH_POSTS = {
        "/api/auth/login", "/api/auth/refresh", "/api/auth/logout"
    };

    @Value("${app.frontend-origin:http://localhost:5173}")
    private String frontendOrigin;

    @Bean
    public UrlBasedCorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(frontendOrigin));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-RetailBrain"));
        cors.setAllowCredentials(true);
        cors.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            CustomUserDetailsService users, PasswordEncoder encoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(encoder);
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(DaoAuthenticationProvider provider) {
        return new ProviderManager(provider);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http, AppUserRepository users, JdbcTemplate db) throws Exception {

        http
            // Handle valid preflight requests before bearer authentication.
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .logout(logout -> logout.disable())

            // These POSTs use the React client's custom header and an exact origin check.
            .csrf(csrf -> csrf.ignoringRequestMatchers(AUTH_POSTS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, AUTH_POSTS)
                .access((authentication, context) -> {
                    var request = context.getRequest();
                    String origin = request.getHeader("Origin");
                    boolean validOrigin = origin == null || frontendOrigin.equals(origin);
                    boolean validHeader = "1".equals(request.getHeader("X-RetailBrain"));
                    return new AuthorizationDecision(validOrigin && validHeader);
                })
                .requestMatchers(HttpMethod.GET, "/api/health").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                .requestMatchers("/api/admin/**").hasRole("OWNER")
                .requestMatchers("/api/manager/**").hasAnyRole("OWNER", "MANAGER")
                .requestMatchers("/api/cashier/**").hasAnyRole("OWNER", "MANAGER", "CASHIER")
                .requestMatchers(HttpMethod.GET, "/api/auth/me")
                .authenticated()
                .anyRequest().denyAll()
            )
            .oauth2ResourceServer(oauth -> oauth.jwt(jwt ->
                jwt.jwtAuthenticationConverter(token -> authenticate(token, users, db))
            ));

        return http.build();
    }

    private JwtAuthenticationToken authenticate(Jwt token, AppUserRepository users,
                                                JdbcTemplate db) {
        String userId = token.getSubject();
        String organizationId = token.getClaimAsString("organizationId");
        if (userId == null || organizationId == null || token.getExpiresAt() == null
                || !token.getExpiresAt().isAfter(Instant.now())) {
            throw new InvalidBearerTokenException("Invalid access token");
        }

        AppUser user = users.findByUserIdAndOrganization_OrganizationId(userId, organizationId)
            .filter(AppUser::isActive)
            .orElseThrow(() -> new InvalidBearerTokenException("Invalid access token"));

        // Older access-only JWTs lack sid and expire normally. For session-backed
        // tokens, check revocation on each request so logout takes effect immediately.
        if (token.hasClaim("sid")) {
            String sid = token.getClaimAsString("sid");
            if (sid == null) throw new InvalidBearerTokenException("Invalid session");
            UUID sessionId;
            try {
                sessionId = UUID.fromString(sid);
            } catch (IllegalArgumentException e) {
                throw new InvalidBearerTokenException("Invalid session");
            }
            Boolean active = db.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM public.auth_sessions
                    WHERE session_id = ? AND user_id = ?
                      AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP
                )
                """, Boolean.class, sessionId, userId);
            if (!Boolean.TRUE.equals(active)) {
                throw new InvalidBearerTokenException("Inactive session");
            }
        }

        var role = new SimpleGrantedAuthority("ROLE_" + user.getRole().name());
        return new JwtAuthenticationToken(token, List.of(role), user.getUserId());
    }
}
