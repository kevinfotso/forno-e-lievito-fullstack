package com.ristorante.webapp.dto;

import jakarta.validation.constraints.*;

public record ContattoRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 2000) String messaggio) {
}
