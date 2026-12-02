package com.emergency.system;

import com.emergency.system.dto.CreateUserRequest;
import com.emergency.system.entity.User;
import com.emergency.system.repository.EmergencyEventRepository;
import com.emergency.system.repository.EmergencyRepository;
import com.emergency.system.repository.UserRepository;
import com.emergency.system.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import jakarta.servlet.http.Cookie;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:emergency-system;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
class EmergencyWorkflowIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private EmergencyRepository emergencyRepository;
    @Autowired private EmergencyEventRepository eventRepository;
    @Autowired private AuthService authService;
    @Autowired private ObjectMapper objectMapper;

    @BeforeEach
    void clearDatabase() {
        eventRepository.deleteAll();
        emergencyRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void firstAdminSetupAndLoginCreateAnAuthenticatedSessionWithoutExposingPassword() throws Exception {
        mockMvc.perform(postWithCsrf("/api/auth/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"First Admin","email":"admin@example.test","password":"test-password","role":"STUDENT"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.password").doesNotExist());

        User stored = userRepository.findByEmail("admin@example.test").orElseThrow();
        org.assertj.core.api.Assertions.assertThat(stored.getPassword()).startsWith("$2");

        mockMvc.perform(postWithCsrf("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@example.test","password":"test-password","role":"ADMIN"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@example.test"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(request().sessionAttribute("SPRING_SECURITY_CONTEXT", org.hamcrest.Matchers.notNullValue()));

        mockMvc.perform(postWithCsrf("/api/auth/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Second Admin","email":"second@example.test","password":"test-password","role":"ADMIN"}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void reportVerifyGuardResolutionAndSecurityClearFollowTheRequiredLifecycle() throws Exception {
        User student = createUser("student@example.test", "STUDENT");
        User guard = createUser("guard@example.test", "GUARD");
        User security = createUser("security@example.test", "SECURITY");
        User faculty = createUser("faculty@example.test", "FACULTY");

        String report = """
                {
                  "type":"FIRE",
                  "description":"Smoke near the east classroom",
                  "severity":"HIGH",
                  "building":"School",
                  "floor":"1",
                  "room":"Classroom 1"
                }
                """;
        mockMvc.perform(postWithCsrf("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(report))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REPORTED"))
                .andExpect(jsonPath("$.reportedBy").value(student.getId()))
                .andExpect(jsonPath("$.history[0].status").value("REPORTED"));

        Long emergencyId = emergencyRepository.findAll().get(0).getId();
        mockMvc.perform(get("/api/emergencies")
                        .with(user(faculty.getEmail()).roles("FACULTY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        mockMvc.perform(get("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(emergencyId))
                .andExpect(jsonPath("$[0].status").value("REPORTED"));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(security.getEmail()).roles("SECURITY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(emergencyId))
                .andExpect(jsonPath("$[0].status").value("REPORTED"));

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/verify", emergencyId)
                        .with(user(student.getEmail()).roles("STUDENT"))
                        )
                .andExpect(status().isForbidden());

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/verify", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY"))
                        )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].guidance.audience").value("STUDENT"))
                .andExpect(jsonPath("$[0].guidance.instructions[*]",
                        hasItem(org.hamcrest.Matchers.containsString("Stay with your class"))));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(guard.getEmail()).roles("GUARD")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].guidance.audience").value("GUARD"))
                .andExpect(jsonPath("$[0].guidance.instructions[*]",
                        hasItem(org.hamcrest.Matchers.containsString("Keep emergency access lanes clear"))));

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/resolution-request", emergencyId)
                        .with(user(guard.getEmail()).roles("GUARD"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"note":"Fire is out; the area has been checked."}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLUTION_REQUESTED"));

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/resolve", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY"))
                        )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.history.length()").value(4));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("RESOLVED"));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(createUser("other@example.test", "STUDENT").getEmail()).roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void registrationCannotAssignPrivilegedRolesAndAccountsAreNotPubliclyEnumerable() throws Exception {
        mockMvc.perform(postWithCsrf("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Impersonator","email":"guard@example.test","password":"test-password","role":"SECURITY"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void securityCanSignInAndCloseAnActiveIncidentWithAnAuditedResolutionNote() throws Exception {
        User security = createUser("security-login@example.test", "SECURITY");
        mockMvc.perform(postWithCsrf("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"security-login@example.test","password":"test-password","role":"SECURITY"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("SECURITY"));

        User student = createUser("reporter@example.test", "STUDENT");
        mockMvc.perform(postWithCsrf("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"FIRE","description":"Small fire in Classroom 2","severity":"HIGH",
                                 "building":"School","floor":"1","room":"Classroom 2"}
                                """))
                .andExpect(status().isCreated());

        Long emergencyId = emergencyRepository.findAll().get(0).getId();
        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/verify", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/close", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Fire extinguished; the area was checked.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.resolutionNote").value("Fire extinguished; the area was checked."))
                .andExpect(jsonPath("$.history[2].message")
                        .value("Security closed the emergency as resolved: Fire extinguished; the area was checked."));

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/close", emergencyId)
                        .with(user(student.getEmail()).roles("STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Not authorized\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void securityCanWithdrawAnActiveAlertAsFalseAlarm() throws Exception {
        User student = createUser("false-alarm-reporter@example.test", "STUDENT");
        User security = createUser("false-alarm-security@example.test", "SECURITY");
        mockMvc.perform(postWithCsrf("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"type":"OTHER","description":"Unconfirmed report","severity":"LOW",
                                 "building":"School","floor":"1","room":"Classroom 3"}
                                """))
                .andExpect(status().isCreated());

        Long emergencyId = emergencyRepository.findAll().get(0).getId();
        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/verify", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(get("/api/emergencies")
                        .with(user(student.getEmail()).roles("STUDENT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].guidance.evacuationRoute.exit").exists())
                .andExpect(jsonPath("$[0].guidance.evacuationRoute.steps").isArray());

        mockMvc.perform(postWithCsrf("/api/emergencies/{id}/false-alarm", emergencyId)
                        .with(user(security.getEmail()).roles("SECURITY")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FALSE_ALARM"))
                .andExpect(jsonPath("$.history[2].status").value("FALSE_ALARM"));
    }

    @Test
    void browserCsrfCookieAndHeaderCanCreateTheInitialAdministrator() throws Exception {
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        Cookie csrfCookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");
        org.assertj.core.api.Assertions.assertThat(csrfCookie).isNotNull();
        String csrfValue = objectMapper.readTree(csrfResult.getResponse().getContentAsString())
                .path("token").asText();
        org.assertj.core.api.Assertions.assertThat(csrfValue).isNotBlank();

        mockMvc.perform(postWithCsrf("/api/auth/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"First Admin","email":"csrf-admin@example.test","password":"test-password","role":"ADMIN"}
                                """))
                .andExpect(status().isCreated());
    }

    private User createUser(String email, String role) {
        authService.createManagedUser(new CreateUserRequest("Test " + role, email, "test-password", role));
        return userRepository.findByEmail(email).orElseThrow();
    }

    private MockHttpServletRequestBuilder postWithCsrf(String uri, Object... uriVariables) throws Exception {
        MvcResult csrfResult = mockMvc.perform(get("/api/auth/csrf")).andReturn();
        Cookie cookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");
        org.assertj.core.api.Assertions.assertThat(cookie).isNotNull();
        String token = objectMapper.readTree(csrfResult.getResponse().getContentAsString())
                .path("token").asText();
        return post(uri, uriVariables)
                .cookie(cookie)
                .header("X-XSRF-TOKEN", token);
    }
}
