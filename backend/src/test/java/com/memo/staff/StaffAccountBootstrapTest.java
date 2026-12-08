package com.memo.staff;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

class StaffAccountBootstrapTest {

    private static final String EMPLOYEE_USERNAME = "MEMO_STAFF_BOOTSTRAP_EMPLOYEE_USERNAME";
    private static final String EMPLOYEE_PASSWORD = "MEMO_STAFF_BOOTSTRAP_EMPLOYEE_PASSWORD";
    private static final String OWNER_USERNAME = "MEMO_STAFF_BOOTSTRAP_OWNER_USERNAME";
    private static final String OWNER_PASSWORD = "MEMO_STAFF_BOOTSTRAP_OWNER_PASSWORD";

    private final Map<String, Object> settings = new HashMap<>(Map.of(
            EMPLOYEE_USERNAME, "  Employee.Demo  ", EMPLOYEE_PASSWORD, "test ${literal} employee ",
            OWNER_USERNAME, "Owner-Demo", OWNER_PASSWORD, "test owner password"));
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);

    @Test
    void runnerIsAbsentByDefault() {
        new ApplicationContextRunner()
                .withUserConfiguration(StaffAccountBootstrap.class)
                .run(context -> assertTrue(context.getBeansOfType(StaffAccountBootstrap.class).isEmpty()));
    }

    @Test
    void provisionsCanonicalUsernamesWithEncodedPasswords() {
        PasswordEncoder encoder = new StaffPasswordConfiguration().staffPasswordEncoder();
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("employee.demo"))).thenReturn("EMPLOYEE");
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("owner-demo"))).thenReturn("OWNER");

        run(encoder);

        ArgumentCaptor<String> employeeHash = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> ownerHash = ArgumentCaptor.forClass(String.class);
        verify(jdbc).update(anyString(), eq("employee.demo"), eq("EMPLOYEE"), employeeHash.capture());
        verify(jdbc).update(anyString(), eq("owner-demo"), eq("OWNER"), ownerHash.capture());
        assertNotEquals(settings.get(EMPLOYEE_PASSWORD), employeeHash.getValue());
        assertNotEquals(settings.get(OWNER_PASSWORD), ownerHash.getValue());
        assertTrue(encoder.matches(settings.get(EMPLOYEE_PASSWORD).toString(), employeeHash.getValue()));
        assertTrue(encoder.matches(settings.get(OWNER_PASSWORD).toString(), ownerHash.getValue()));
    }

    @Test
    void reportsAllMissingSettingsBeforeEncodingOrWriting() {
        settings.remove(EMPLOYEE_USERNAME);
        settings.put(OWNER_PASSWORD, " \t");
        PasswordEncoder encoder = mock(PasswordEncoder.class);

        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> run(encoder));

        assertEquals("Missing staff bootstrap settings: " + EMPLOYEE_USERNAME + ", " + OWNER_PASSWORD,
                exception.getMessage());
        verifyNoInteractions(jdbc, encoder);
    }

    @Test
    void rejectsDuplicateCanonicalUsernamesBeforeEncodingOrWriting() {
        settings.put(OWNER_USERNAME, "EMPLOYEE.DEMO");
        PasswordEncoder encoder = mock(PasswordEncoder.class);

        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> run(encoder));

        assertEquals(EMPLOYEE_USERNAME + " and " + OWNER_USERNAME + " must be distinct", exception.getMessage());
        verifyNoInteractions(jdbc, encoder);
    }

    @Test
    void rejectsInvalidUsernamesBeforeEncodingOrWriting() {
        settings.put(OWNER_USERNAME, "owner demo");
        PasswordEncoder encoder = mock(PasswordEncoder.class);

        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> run(encoder));

        assertEquals("Invalid staff username in " + OWNER_USERNAME, exception.getMessage());
        verifyNoInteractions(jdbc, encoder);
    }

    @Test
    void checksPasswordLengthInUtf8BytesBeforeEncodingOrWriting() {
        settings.put(OWNER_PASSWORD, "é".repeat(37));
        PasswordEncoder encoder = mock(PasswordEncoder.class);

        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> run(encoder));

        assertEquals(OWNER_PASSWORD + " must be at most 72 UTF-8 bytes", exception.getMessage());
        verifyNoInteractions(jdbc, encoder);
    }

    @Test
    void repeatedRunPreservesExistingAccountsEvenWithDifferentPasswords() {
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(settings.get(EMPLOYEE_PASSWORD).toString())).thenReturn("employee hash");
        when(encoder.encode(settings.get(OWNER_PASSWORD).toString())).thenReturn("owner hash");
        when(jdbc.queryForList(anyString(), eq(String.class), eq("employee.demo")))
                .thenReturn(List.of()).thenReturn(List.of("EMPLOYEE"));
        when(jdbc.queryForList(anyString(), eq(String.class), eq("owner-demo")))
                .thenReturn(List.of()).thenReturn(List.of("OWNER"));
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("employee.demo"))).thenReturn("EMPLOYEE");
        when(jdbc.queryForObject(anyString(), eq(String.class), eq("owner-demo"))).thenReturn("OWNER");

        run(encoder);
        settings.put(EMPLOYEE_PASSWORD, "different test employee password");
        settings.put(OWNER_PASSWORD, "different test owner password");
        run(encoder);

        verify(jdbc).update(anyString(), eq("employee.demo"), eq("EMPLOYEE"), eq("employee hash"));
        verify(jdbc).update(anyString(), eq("owner-demo"), eq("OWNER"), eq("owner hash"));
        verify(encoder).encode("test ${literal} employee ");
        verify(encoder).encode("test owner password");
        verifyNoMoreInteractions(encoder);
    }

    @Test
    void rejectsExistingUsernameWithDifferentRole() {
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(jdbc.queryForList(anyString(), eq(String.class), eq("employee.demo"))).thenReturn(List.of("OWNER"));

        IllegalStateException exception = assertThrows(IllegalStateException.class, () -> run(encoder));

        assertEquals("Configured EMPLOYEE username belongs to a different role", exception.getMessage());
        verify(jdbc).queryForList(anyString(), eq(String.class), eq("employee.demo"));
        verifyNoMoreInteractions(jdbc);
        verifyNoInteractions(encoder);
    }

    private void run(PasswordEncoder encoder) {
        ConfigurableEnvironment environment = mock(ConfigurableEnvironment.class);
        when(environment.getSystemEnvironment()).thenReturn(settings);
        new StaffAccountBootstrap(environment, jdbc, encoder).run(new DefaultApplicationArguments());
    }
}
