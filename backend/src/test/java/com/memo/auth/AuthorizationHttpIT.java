package com.memo.auth;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.ResultSet;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.autoconfigure.exclude=org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration")
@Import(AuthorizationHttpIT.ProtectedHandlers.class)
class AuthorizationHttpIT {
    @LocalServerPort
    private int port;
    @Autowired
    private PasswordEncoder encoder;
    @Autowired
    private ProtectedHandlers handlers;
    @MockitoBean
    private JdbcTemplate jdbc;

    private CookieManager cookies;
    private HttpClient client;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setup() throws Exception {
        cookies = new CookieManager();
        client = HttpClient.newBuilder().cookieHandler(cookies)
                .followRedirects(HttpClient.Redirect.NEVER).build();
        handlers.writes.set(0);
        String hash = encoder.encode("isolated-test-password");
        when(jdbc.query(anyString(), any(RowMapper.class), any(Object.class))).thenAnswer(invocation -> {
            String username = invocation.getArgument(2);
            if (!List.of("employee", "owner").contains(username)) {
                return List.of();
            }
            ResultSet row = mock(ResultSet.class);
            when(row.getString("username")).thenReturn(username);
            when(row.getString("role")).thenReturn(username.toUpperCase(java.util.Locale.ROOT));
            when(row.getString("password_hash")).thenReturn(hash);
            RowMapper<?> mapper = invocation.getArgument(1);
            return List.of(mapper.mapRow(row, 0));
        });
        when(jdbc.queryForObject("SELECT 1", Integer.class)).thenReturn(1);
    }

    @Test
    void guestAccess() throws Exception {
        assertEquals(200, get("/api/status").statusCode());
        assertEquals(204, get("/api/auth/csrf").statusCode());
        assertFalse(token().isEmpty());
        denied(get("/api/employee/policy-test"), 401);
        denied(get("/api/owner/policy-test"), 401);
        denied(get("/api/unmatched/policy-test"), 401);
    }

    @ParameterizedTest
    @ValueSource(strings = {"employee", "owner"})
    void roleAccessAndCsrf(String role) throws Exception {
        assertEquals(204, get("/api/auth/csrf").statusCode());
        assertEquals(204, post("/api/auth/login", "username=" + role + "&password=isolated-test-password", token()).statusCode());
        assertEquals(204, get("/api/auth/csrf").statusCode());
        assertEquals(200, get("/api/" + role + "/policy-test").statusCode());
        String other = role.equals("employee") ? "owner" : "employee";
        denied(get("/api/" + other + "/policy-test"), 403);
        denied(get("/api/unmatched/policy-test"), 403);
        String writePath = "/api/" + role + "/policy-test";
        denied(post(writePath, "", null), 403);
        denied(post(writePath, "", "invalid"), 403);
        assertEquals(0, handlers.writes.get());
        assertEquals(204, post(writePath, "", token()).statusCode());
        assertEquals(1, handlers.writes.get());
        denied(post("/api/" + other + "/policy-test", "", token()), 403);
        assertEquals(1, handlers.writes.get());
    }

    private HttpResponse<String> get(String path) throws Exception {
        return client.send(HttpRequest.newBuilder(uri(path)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> post(String path, String body, String csrf) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri(path))
                .header("Content-Type", "application/x-www-form-urlencoded");
        if (csrf != null) {
            request.header("X-XSRF-TOKEN", csrf);
        }
        return client.send(request.POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private URI uri(String path) {
        return URI.create("http://127.0.0.1:" + port + path);
    }

    private String token() {
        return cookies.getCookieStore().getCookies().stream()
                .filter(cookie -> cookie.getName().equals("XSRF-TOKEN"))
                .findFirst().orElseThrow().getValue();
    }

    private static void denied(HttpResponse<String> response, int status) {
        assertEquals(status, response.statusCode());
        assertEquals("", response.body());
        assertFalse(response.headers().firstValue("Location").isPresent());
    }

    @RestController
    static class ProtectedHandlers {
        private final AtomicInteger writes = new AtomicInteger();

        @GetMapping({"/api/employee/policy-test", "/api/owner/policy-test", "/api/unmatched/policy-test"})
        String read() {
            return "allowed";
        }

        @PostMapping({"/api/employee/policy-test", "/api/owner/policy-test"})
        ResponseEntity<Void> write() {
            writes.incrementAndGet();
            return ResponseEntity.noContent().build();
        }
    }
}
