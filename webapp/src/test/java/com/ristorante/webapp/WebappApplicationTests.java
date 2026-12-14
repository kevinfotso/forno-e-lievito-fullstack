package com.ristorante.webapp;

import com.ristorante.webapp.config.JwtConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;

import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:ristorante;MODE=MySQL;DB_CLOSE_DELAY=-1",
		"spring.datasource.driver-class-name=org.h2.Driver",
		"spring.datasource.username=sa",
		"spring.datasource.password=",
		"spring.jpa.hibernate.ddl-auto=create-drop",
		"spring.ai.google.genai.api-key=test-only-placeholder-key",
		"app.admin.username=staff",
		"app.admin.password=test-admin-password",
		"app.jwt.secret=test-jwt-secret-must-be-at-least-32-bytes-long"
})
@AutoConfigureMockMvc
class WebappApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JwtEncoder jwtEncoder;

	@Test
	void contextLoads() {
	}

	@Test
	void publicCatalogIsReadableAndAdminRoutesRequireAuthentication() throws Exception {
		mockMvc.perform(get("/api/prodotti"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content").isArray());

		mockMvc.perform(get("/api/admin/session"))
				.andExpect(status().isUnauthorized())
				.andExpect(result -> {
					String challenge = result.getResponse().getHeader("WWW-Authenticate");
					assertTrue(challenge == null || !challenge.startsWith("Basic"));
				});

		mockMvc.perform(post("/api/categorie")
						.contentType("application/json")
						.content("{\"nome\":\"Primi\"}"))
				.andExpect(status().isForbidden());

		CsrfData csrf = csrfData();
		mockMvc.perform(withCsrf(post("/api/categorie")
						.contentType("application/json")
						.content("{\"nome\":\"Primi\"}"), csrf))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/prenotazioni"))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/prenotazioni/tavoli-occupati")
						.param("data", LocalDateTime.now().plusDays(2).toLocalDate().toString())
						.param("ora", "19:30"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isArray());
		mockMvc.perform(withCsrf(put("/api/prenotazioni/1")
						.contentType("application/json")
						.content("{}"), csrf))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(withCsrf(delete("/api/prenotazioni/1"), csrf))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/admin/session")
						.cookie(adminAccessCookie()))
				.andExpect(status().isNoContent());
	}

	@Test
	void jwtLoginSetsHttpOnlyCookieAndRejectsInvalidCredentials() throws Exception {
		CsrfData csrf = csrfData();
		MvcResult result = mockMvc.perform(withCsrf(post("/api/auth/token")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"username\":\"staff\",\"password\":\"test-admin-password\"}"), csrf))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.tokenType").value("Bearer"))
				.andExpect(jsonPath("$.expiresIn").value(900))
				.andExpect(jsonPath("$.accessToken").doesNotExist())
				.andReturn();

		Cookie accessCookie = result.getResponse().getCookie("__Host-ristorante_access");
		assertTrue(accessCookie != null && accessCookie.isHttpOnly() && accessCookie.getSecure());
		String setCookie = result.getResponse().getHeader("Set-Cookie");
		assertTrue(setCookie != null && setCookie.contains("SameSite=Strict"));
		mockMvc.perform(get("/api/admin/session")
						.cookie(accessCookie))
				.andExpect(status().isNoContent());

		MvcResult logoutResult = mockMvc.perform(withCsrf(
						post("/api/auth/logout").cookie(accessCookie), csrf))
				.andExpect(status().isNoContent())
				.andReturn();
		String logoutCookie = logoutResult.getResponse().getHeader("Set-Cookie");
		assertTrue(logoutCookie != null && logoutCookie.contains("Max-Age=0"));

		mockMvc.perform(withCsrf(post("/api/auth/token")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"username\":\"staff\",\"password\":\"wrong-password\"}"), csrf))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void jwtWithUnexpectedIssuerOrAudienceIsRejected() throws Exception {
		mockMvc.perform(get("/api/admin/session")
						.header("Authorization", "Bearer " + createToken("unexpected-issuer", JwtConfig.AUDIENCE)))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(get("/api/admin/session")
						.header("Authorization", "Bearer " + createToken(JwtConfig.ISSUER, "unexpected-audience")))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void frontendOriginCanMakeCorsPreflightRequests() throws Exception {
		mockMvc.perform(options("/api/prodotti")
						.header("Origin", "http://localhost:5173")
						.header("Access-Control-Request-Method", "POST")
						.header("Access-Control-Request-Headers", "content-type,x-xsrf-token,authorization"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
	}

	@Test
	void reservationAndContactRequestsArePersistedForStaff() throws Exception {
		String dateTime = LocalDateTime.now().plusDays(2).withSecond(0).withNano(0).toString();
		CsrfData csrf = csrfData();
		mockMvc.perform(withCsrf(
						post("/api/prenotazioni")
								.contentType("application/json")
								.content("""
										{"nome":"Mario Rossi","email":"mario@example.it","telefono":"+39 333 1234567",
										 "dataOra":"%s","persone":2,"note":"Seggiolone"}
										""".formatted(dateTime)),
						csrf))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.stato").value("IN_ATTESA"))
				.andExpect(jsonPath("$.tipoOrdine").value("TAVOLO"));

		mockMvc.perform(withCsrf(post("/api/contatti")
						.contentType("application/json")
						.content("""
								{"nome":"Mario Rossi","email":"mario@example.it","messaggio":"Informazioni allergeni"}
								"""), csrf))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/admin/prenotazioni")
						.cookie(adminAccessCookie()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].email").value("mario@example.it"))
				.andExpect(jsonPath("$[0].tipoOrdine").value("TAVOLO"));

		mockMvc.perform(get("/api/admin/contatti")
						.cookie(adminAccessCookie()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].messaggio").value("Informazioni allergeni"));
	}

	@Test
	void tableReservationsExposeAvailabilityAndPersistOrderDetails() throws Exception {
		LocalDateTime slot = LocalDateTime.now().plusDays(2)
				.withHour(19)
				.withMinute(30)
				.withSecond(0)
				.withNano(0);
		CsrfData csrf = csrfData();
		String tableReservation = """
				{"nome":"Giulia Bianchi","email":"giulia@example.it","telefono":"+39 333 1234567",
				 "dataOra":"%s","persone":4,"tipoOrdine":"TAVOLO","numeroTavolo":"T4",
				 "dettaglioOrdine":"Diavola — supplementi: olive nere","totaleStimato":12.50}
				""".formatted(slot);

		mockMvc.perform(withCsrf(post("/api/prenotazioni")
						.contentType(MediaType.APPLICATION_JSON)
						.content(tableReservation), csrf))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tipoOrdine").value("TAVOLO"))
				.andExpect(jsonPath("$.numeroTavolo").value("T4"))
				.andExpect(jsonPath("$.dettaglioOrdine").value("Diavola — supplementi: olive nere"))
				.andExpect(jsonPath("$.totaleStimato").value(12.50));

		mockMvc.perform(get("/api/prenotazioni/tavoli-occupati")
						.param("data", slot.toLocalDate().toString())
						.param("ora", "19:30"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0]").value("T4"));

		mockMvc.perform(withCsrf(post("/api/prenotazioni")
						.contentType(MediaType.APPLICATION_JSON)
						.content(tableReservation), csrf))
				.andExpect(status().isConflict());

		String takeoutReservation = """
				{"nome":"Luca Verdi","email":"luca@example.it","telefono":"+39 333 1234567",
				 "dataOra":"%s","persone":1,"tipoOrdine":"ASPORTO","numeroTavolo":"T8",
				 "dettaglioOrdine":"Margherita","totaleStimato":7.50}
				""".formatted(slot.plusHours(1));
		mockMvc.perform(withCsrf(post("/api/prenotazioni")
						.contentType(MediaType.APPLICATION_JSON)
						.content(takeoutReservation), csrf))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.tipoOrdine").value("ASPORTO"))
				.andExpect(jsonPath("$.stato").value("CONFERMATA"))
				.andExpect(jsonPath("$.numeroTavolo").doesNotExist());
	}

	@Test
	void staffCanConfirmOrRejectPendingReservationsOnly() throws Exception {
		CsrfData csrf = csrfData();
		String reservationJson = """
				{"nome":"Anna Verdi","email":"anna@example.it","telefono":"+39 333 1234567",
				 "dataOra":"%s","persone":2,"tipoOrdine":"TAVOLO","numeroTavolo":"T9"}
				""".formatted(LocalDateTime.now().plusDays(12).withHour(19).withMinute(30)
						.withSecond(0).withNano(0));
		MvcResult created = mockMvc.perform(withCsrf(post("/api/prenotazioni")
						.contentType(MediaType.APPLICATION_JSON)
						.content(reservationJson), csrf))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.stato").value("IN_ATTESA"))
				.andReturn();
		Matcher idMatcher = Pattern.compile("\"id\":(\\d+)")
				.matcher(created.getResponse().getContentAsString());
		assertTrue(idMatcher.find());
		long reservationId = Long.parseLong(idMatcher.group(1));

		mockMvc.perform(withCsrf(put("/api/admin/prenotazioni/{id}/stato", reservationId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"stato\":\"CONFERMATA\"}"), csrf))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(withCsrf(put("/api/admin/prenotazioni/{id}/stato", reservationId)
						.cookie(adminAccessCookie())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"stato\":\"CONFERMATA\"}"), csrf))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(reservationId))
				.andExpect(jsonPath("$.stato").value("CONFERMATA"));

		mockMvc.perform(withCsrf(put("/api/admin/prenotazioni/{id}/stato", reservationId)
						.cookie(adminAccessCookie())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"stato\":\"RIFIUTATA\"}"), csrf))
				.andExpect(status().isConflict());

		String rejectedReservationJson = """
				{"nome":"Anna Verdi","email":"anna@example.it","telefono":"+39 333 1234567",
				 "dataOra":"%s","persone":2,"tipoOrdine":"TAVOLO","numeroTavolo":"T10"}
				""".formatted(LocalDateTime.now().plusDays(13).withHour(19).withMinute(30)
						.withSecond(0).withNano(0));
		MvcResult rejected = mockMvc.perform(withCsrf(post("/api/prenotazioni")
						.contentType(MediaType.APPLICATION_JSON)
						.content(rejectedReservationJson), csrf))
				.andExpect(status().isCreated())
				.andReturn();
		Matcher rejectedIdMatcher = Pattern.compile("\"id\":(\\d+)")
				.matcher(rejected.getResponse().getContentAsString());
		assertTrue(rejectedIdMatcher.find());
		long rejectedReservationId = Long.parseLong(rejectedIdMatcher.group(1));

		mockMvc.perform(withCsrf(put("/api/admin/prenotazioni/{id}/stato", rejectedReservationId)
						.cookie(adminAccessCookie())
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"stato\":\"RIFIUTATA\"}"), csrf))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.stato").value("RIFIUTATA"));
	}

	private Cookie adminAccessCookie() {
		return new Cookie("__Host-ristorante_access",
				createToken(JwtConfig.ISSUER, JwtConfig.AUDIENCE));
	}

	private CsrfData csrfData() throws Exception {
		MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
				.andExpect(status().isOk())
				.andReturn();
		Matcher tokenMatcher = Pattern.compile("\"token\":\"([^\"]+)\"")
				.matcher(result.getResponse().getContentAsString());
		assertTrue(tokenMatcher.find());
		Cookie csrfCookie = result.getResponse().getCookie("__Host-ristorante_csrf");
		assertTrue(csrfCookie != null);
		return new CsrfData(tokenMatcher.group(1), csrfCookie);
	}

	private String createToken(String issuer, String audience) {
		Instant issuedAt = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(issuer)
				.audience(List.of(audience))
				.issuedAt(issuedAt)
				.expiresAt(issuedAt.plusSeconds(60))
				.subject("staff")
				.claim("roles", List.of("ADMIN"))
				.build();
		return jwtEncoder.encode(JwtEncoderParameters.from(
				JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
	}

	private MockHttpServletRequestBuilder withCsrf(
			MockHttpServletRequestBuilder request, CsrfData csrf) {
		return request.cookie(csrf.cookie()).header("X-XSRF-TOKEN", csrf.token());
	}

	private record CsrfData(String token, Cookie cookie) {
	}
}
