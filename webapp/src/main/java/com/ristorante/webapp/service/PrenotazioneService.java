package com.ristorante.webapp.service;

import com.ristorante.webapp.dto.PrenotazioneRequest;
import com.ristorante.webapp.entity.Prenotazione;
import com.ristorante.webapp.repository.PrenotazioneRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PrenotazioneService {

    private final PrenotazioneRepository repository;

    @Transactional
    public Prenotazione create(PrenotazioneRequest request) {
        if ("TAVOLO".equals(request.tipoOrdine())
                && request.numeroTavolo() != null
                && repository.existsByTipoOrdineAndDataOraAndNumeroTavolo(
                        request.tipoOrdine(), request.dataOra(), request.numeroTavolo())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Il tavolo non è più disponibile per questo orario.");
        }

        try {
            return repository.saveAndFlush(Prenotazione.builder()
                    .nome(request.nome().trim())
                    .email(request.email().trim())
                    .telefono(request.telefono().trim())
                    .dataOra(request.dataOra())
                    .persone(request.persone())
                    .tipoOrdine(request.tipoOrdine())
                    .numeroTavolo(request.numeroTavolo())
                    .dettaglioOrdine(request.dettaglioOrdine())
                    .totaleStimato(request.totaleStimato())
                    .note(request.note() == null ? null : request.note().trim())
                    .stato("ASPORTO".equals(request.tipoOrdine())
                            ? "CONFERMATA"
                            : "IN_ATTESA")
                    .build());
        } catch (DataIntegrityViolationException exception) {
            if ("TAVOLO".equals(request.tipoOrdine()) && request.numeroTavolo() != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Il tavolo non è più disponibile per questo orario.",
                        exception);
            }
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<String> findOccupiedTables(LocalDate date, LocalTime time) {
        return repository.findOccupiedTableNumbers(
                "TAVOLO", LocalDateTime.of(date, time));
    }

    @Transactional(readOnly = true)
    public List<Prenotazione> findRecent() {
        return repository.findTop100ByOrderByRicevutaIlDesc();
    }

    @Transactional
    public Prenotazione updateStatus(Long id, String stato) {
        Prenotazione prenotazione = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Prenotazione non trovata."));
        if (!"IN_ATTESA".equals(prenotazione.getStato())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Solo le prenotazioni in attesa possono essere aggiornate.");
        }

        prenotazione.setStato(stato);
        return repository.save(prenotazione);
    }
}
