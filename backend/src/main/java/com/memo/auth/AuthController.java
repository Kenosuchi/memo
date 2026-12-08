package com.memo.auth;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AuthController {
    @GetMapping("/api/auth/csrf")
    ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/auth/session")
    Map<String, String> session(Authentication authentication) {
        String authority = authentication.getAuthorities().iterator().next().getAuthority();
        return Map.of("username", authentication.getName(), "role", authority.substring("ROLE_".length()));
    }
}
