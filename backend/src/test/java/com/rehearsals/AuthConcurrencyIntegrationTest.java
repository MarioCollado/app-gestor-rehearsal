package com.rehearsals;

import static org.assertj.core.api.Assertions.assertThat;

import com.rehearsals.auth.api.AuthResponse;
import com.rehearsals.auth.api.RefreshRequest;
import com.rehearsals.auth.api.RegisterRequest;
import com.rehearsals.auth.service.AuthService;
import com.rehearsals.common.error.ApiProblemException;
import com.rehearsals.users.repository.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Carreras reales contra PostgreSQL: registro con el mismo email y refresh con el mismo token. */
@SpringBootTest(properties = "JWT_SECRET=integration-test-jwt-secret-at-least-32-bytes-long")
@Testcontainers
@ActiveProfiles("test")
class AuthConcurrencyIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void concurrentRegistrationWithSameEmailCreatesExactlyOneAccount() throws Exception {
        String email = "race-" + UUID.randomUUID() + "@example.com";
        RegisterRequest request = new RegisterRequest(email, "Password123", "Carrera", "Europe/Madrid");

        List<Outcome> outcomes = runConcurrently(2, () -> authService.register(request));

        assertThat(outcomes.stream().filter(Outcome::success)).hasSize(1);
        assertThat(outcomes.stream().filter(outcome -> !outcome.success()))
                .singleElement()
                .extracting(Outcome::errorCode)
                .isEqualTo("EMAIL_ALREADY_EXISTS");
        assertThat(userRepository.findByEmailAndDeletedAtIsNull(email)).isPresent();
    }

    @Test
    void concurrentRefreshWithSameTokenRotatesOnlyOnce() throws Exception {
        String email = "refresh-" + UUID.randomUUID() + "@example.com";
        AuthResponse session = authService.register(
                new RegisterRequest(email, "Password123", "Carrera", "Europe/Madrid"));
        RefreshRequest request = new RefreshRequest(session.refreshToken());

        List<Outcome> outcomes = runConcurrently(2, () -> authService.refresh(request));

        assertThat(outcomes.stream().filter(Outcome::success)).hasSize(1);
        assertThat(outcomes.stream().filter(outcome -> !outcome.success()))
                .singleElement()
                .extracting(Outcome::errorCode)
                .isEqualTo("REFRESH_TOKEN_REUSED");
    }

    /** Lanza las tareas a la vez: todas esperan a un latch común antes de ejecutarse. */
    private static List<Outcome> runConcurrently(int threads, Callable<?> task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<Outcome>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                futures.add(pool.submit(() -> {
                    start.await();
                    try {
                        task.call();
                        return Outcome.ok();
                    } catch (ApiProblemException ex) {
                        return Outcome.fail(ex.getCode());
                    }
                }));
            }
            start.countDown();
            List<Outcome> outcomes = new ArrayList<>();
            for (Future<Outcome> future : futures) {
                outcomes.add(future.get(30, TimeUnit.SECONDS));
            }
            return outcomes;
        } finally {
            pool.shutdownNow();
        }
    }

    private record Outcome(boolean success, String errorCode) {
        static Outcome ok() {
            return new Outcome(true, null);
        }

        static Outcome fail(String code) {
            return new Outcome(false, code);
        }
    }
}
