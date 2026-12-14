package com.ristorante.webapp.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;

public record PrenotazioneRequest(
        @NotBlank @Size(max = 120) String nome,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Pattern(regexp = "^[+0-9][0-9 ()-]{6,29}$") String telefono,
        @NotNull @Future LocalDateTime dataOra,
        @NotNull @Min(1) Integer persone,
        @Size(max = 1000) String note,
        @Pattern(regexp = "TAVOLO|ASPORTO") String tipoOrdine,
        @Size(max = 10) @Pattern(regexp = "T(?:[1-9]|10)") String numeroTavolo,
        @Size(max = 10000) String dettaglioOrdine,
        @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal totaleStimato) {

    public PrenotazioneRequest {
        tipoOrdine = tipoOrdine == null || tipoOrdine.isBlank()
                ? "TAVOLO"
                : tipoOrdine.trim().toUpperCase(Locale.ROOT);
        numeroTavolo = numeroTavolo == null || numeroTavolo.isBlank()
                ? null
                : numeroTavolo.trim().toUpperCase(Locale.ROOT);
        dettaglioOrdine = dettaglioOrdine == null || dettaglioOrdine.isBlank()
                ? null
                : dettaglioOrdine.trim();

        if ("ASPORTO".equals(tipoOrdine)) {
            numeroTavolo = null;
        }
    }
}
