package com.ristorante.webapp.dto;

import java.time.LocalDateTime;
import java.math.BigDecimal;

public record PrenotazioneRicevutaDto(
        Long id,
        String stato,
        LocalDateTime dataOra,
        String tipoOrdine,
        String numeroTavolo,
        String dettaglioOrdine,
        BigDecimal totaleStimato) {
}
