package com.ristorante.webapp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PrenotazioneStatoRequest(
        @NotBlank @Pattern(regexp = "CONFERMATA|RIFIUTATA") String stato) {
}
