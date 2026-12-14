package com.ristorante.webapp.controller;

import com.ristorante.webapp.entity.Prenotazione;
import com.ristorante.webapp.entity.RichiestaContatto;
import com.ristorante.webapp.dto.PrenotazioneRicevutaDto;
import com.ristorante.webapp.dto.PrenotazioneStatoRequest;
import com.ristorante.webapp.service.PrenotazioneService;
import com.ristorante.webapp.service.RichiestaContattoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final PrenotazioneService prenotazioneService;
    private final RichiestaContattoService contattoService;

    @GetMapping("/session")
    public ResponseEntity<Void> verifySession() {
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/prenotazioni")
    public List<Prenotazione> prenotazioni() {
        return prenotazioneService.findRecent();
    }

    @PutMapping("/prenotazioni/{id}/stato")
    public ResponseEntity<PrenotazioneRicevutaDto> updatePrenotazioneStatus(
            @PathVariable Long id,
            @Valid @RequestBody PrenotazioneStatoRequest request) {
        Prenotazione saved = prenotazioneService.updateStatus(id, request.stato());
        return ResponseEntity.ok(new PrenotazioneRicevutaDto(
                saved.getId(),
                saved.getStato(),
                saved.getDataOra(),
                saved.getTipoOrdine(),
                saved.getNumeroTavolo(),
                saved.getDettaglioOrdine(),
                saved.getTotaleStimato()));
    }

    @GetMapping("/contatti")
    public List<RichiestaContatto> contatti() {
        return contattoService.findRecent();
    }
}
