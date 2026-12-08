package com.memo.auth;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.filter.DelegatingFilterProxy;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.autoconfigure.exclude=org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration")
class AuthSecurityTest {
    @Autowired WebApplicationContext context;
    @Autowired PasswordEncoder encoder;
    @MockitoBean JdbcTemplate jdbc;
    MockMvc mvc;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(new DelegatingFilterProxy("springSecurityFilterChain", context)).build();
    }

    @Test
    void csrfFailuresAndAnonymousSession() throws Exception {
        mvc.perform(get("/api/auth/session")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login")).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout")).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/login").cookie(new Cookie("XSRF-TOKEN", "one"))
                .header("X-XSRF-TOKEN", "wrong")).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout").cookie(new Cookie("XSRF-TOKEN", "one"))
                .header("X-XSRF-TOKEN", "wrong")).andExpect(status().isForbidden());
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"EMPLOYEE", "OWNER"})
    @SuppressWarnings({"unchecked", "rawtypes"})
    void loginSessionAndLogout(String role) throws Exception {
        var user = org.springframework.security.core.userdetails.User.withUsername("employee")
                .password(encoder.encode("secret")).roles(role).build();
        when(jdbc.query(anyString(), any(RowMapper.class), any(Object.class)))
                .thenReturn(java.util.List.of(user));
        Cookie token = mvc.perform(get("/api/auth/csrf")).andExpect(status().isNoContent())
                .andReturn().getResponse().getCookie("XSRF-TOKEN");
        mvc.perform(post("/api/auth/login").cookie(token).header("X-XSRF-TOKEN", token.getValue())
                .param("username", "employee").param("password", "wrong"))
                .andExpect(status().isUnauthorized());
        MockHttpSession original = new MockHttpSession(context.getServletContext(), "existing-session");
        original.setNew(false);
        String oldId = original.getId();
        var result = mvc.perform(post("/api/auth/login").session(original).cookie(token, new Cookie("JSESSIONID", oldId))
                .with(request -> { request.setRequestedSessionId(oldId); request.setRequestedSessionIdValid(true); return request; })
                .header("X-XSRF-TOKEN", token.getValue()).param("username", "employee")
                .param("password", "secret")).andExpect(status().isNoContent()).andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        org.junit.jupiter.api.Assertions.assertNotEquals(oldId, session.getId());
        mvc.perform(get("/api/auth/session").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("employee"))
                .andExpect(jsonPath("$.role").value(role));
        mvc.perform(get("/api/unmatched").session(session)).andExpect(status().isForbidden());
        Cookie fresh = mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isNoContent()).andReturn().getResponse().getCookie("XSRF-TOKEN");
        mvc.perform(post("/api/auth/logout").session(session).cookie(fresh)
                .header("X-XSRF-TOKEN", fresh.getValue())).andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertTrue(session.isInvalid());
        mvc.perform(get("/api/auth/session")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/csrf")).andExpect(status().isNoContent())
                .andExpect(cookie().exists("XSRF-TOKEN"));
    }

    @Test
    void unknownUserAndReadiness() throws Exception {
        Cookie token = mvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        mvc.perform(post("/api/auth/login").cookie(token).header("X-XSRF-TOKEN", token.getValue())
                .param("username", "missing").param("password", "invalid"))
                .andExpect(status().isUnauthorized()).andExpect(content().string(""));
        when(jdbc.queryForObject("SELECT 1", Integer.class)).thenReturn(1);
        mvc.perform(get("/api/status")).andExpect(status().isOk());
        when(jdbc.queryForObject("SELECT 1", Integer.class))
                .thenThrow(new org.springframework.jdbc.CannotGetJdbcConnectionException("private details"));
        mvc.perform(get("/api/status")).andExpect(status().isServiceUnavailable())
                .andExpect(content().json("{\"status\":\"unavailable\"}"));
        mvc.perform(get("/login")).andExpect(status().isUnauthorized());
    }
}
