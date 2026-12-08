package com.memo.staff;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Component
@ConditionalOnProperty(name = "memo.staff-bootstrap.enabled", havingValue = "true")
class StaffAccountBootstrap implements ApplicationRunner {

    private static final String EMPLOYEE_USERNAME = "MEMO_STAFF_BOOTSTRAP_EMPLOYEE_USERNAME";
    private static final String EMPLOYEE_PASSWORD = "MEMO_STAFF_BOOTSTRAP_EMPLOYEE_PASSWORD";
    private static final String OWNER_USERNAME = "MEMO_STAFF_BOOTSTRAP_OWNER_USERNAME";
    private static final String OWNER_PASSWORD = "MEMO_STAFF_BOOTSTRAP_OWNER_PASSWORD";
    private static final List<String> REQUIRED_SETTINGS = List.of(
            EMPLOYEE_USERNAME, EMPLOYEE_PASSWORD, OWNER_USERNAME, OWNER_PASSWORD);
    private static final Pattern USERNAME_PATTERN = Pattern.compile("[a-z0-9][a-z0-9._-]{0,63}");
    private static final int BCRYPT_MAX_PASSWORD_BYTES = 72;

    private final ConfigurableEnvironment environment;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;

    StaffAccountBootstrap(ConfigurableEnvironment environment, JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this.environment = environment;
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // Read the raw environment so Spring does not expand placeholders inside credentials.
        Map<String, Object> settings = environment.getSystemEnvironment();
        List<String> missing = REQUIRED_SETTINGS.stream()
                .filter(name -> !StringUtils.hasText(Objects.toString(settings.get(name), "")))
                .toList();
        if (!missing.isEmpty()) {
            throw new IllegalStateException("Missing staff bootstrap settings: " + String.join(", ", missing));
        }

        String employeeUsername = canonicalUsername(settings.get(EMPLOYEE_USERNAME).toString(), EMPLOYEE_USERNAME);
        String ownerUsername = canonicalUsername(settings.get(OWNER_USERNAME).toString(), OWNER_USERNAME);
        if (employeeUsername.equals(ownerUsername)) {
            throw new IllegalStateException(EMPLOYEE_USERNAME + " and " + OWNER_USERNAME + " must be distinct");
        }
        String employeePassword = validatedPassword(settings.get(EMPLOYEE_PASSWORD).toString(), EMPLOYEE_PASSWORD);
        String ownerPassword = validatedPassword(settings.get(OWNER_PASSWORD).toString(), OWNER_PASSWORD);

        provision(employeeUsername, employeePassword, "EMPLOYEE");
        provision(ownerUsername, ownerPassword, "OWNER");
    }

    private static String canonicalUsername(String value, String setting) {
        String username = value.strip().toLowerCase(Locale.ROOT);
        if (!USERNAME_PATTERN.matcher(username).matches()) {
            throw new IllegalStateException("Invalid staff username in " + setting);
        }
        return username;
    }

    private static String validatedPassword(String password, String setting) {
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_PASSWORD_BYTES) {
            throw new IllegalStateException(setting + " must be at most " + BCRYPT_MAX_PASSWORD_BYTES + " UTF-8 bytes");
        }
        return password;
    }

    private void provision(String username, String password, String role) {
        List<String> existingRoles = jdbc.queryForList(
                "SELECT role FROM staff_account WHERE username = ?", String.class, username);
        String persistedRole = existingRoles.isEmpty()
                ? insertAccount(username, password, role)
                : existingRoles.getFirst();
        if (!role.equals(persistedRole)) {
            throw new IllegalStateException("Configured " + role + " username belongs to a different role");
        }
    }

    private String insertAccount(String username, String password, String role) {
        // A concurrent bootstrap may insert this username after the initial read.
        jdbc.update("""
                INSERT INTO staff_account (username, role, password_hash) VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE username = staff_account.username
                """, username, role, passwordEncoder.encode(password));
        return jdbc.queryForObject(
                "SELECT role FROM staff_account WHERE username = ? FOR UPDATE", String.class, username);
    }
}
