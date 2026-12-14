package com.ristorante.webapp.controller;

import com.ristorante.webapp.dto.PrenotazioneRicevutaDto;
import com.ristorante.webapp.dto.PrenotazioneRequest;
import com.ristorante.webapp.service.PrenotazioneService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@RestController
@RequestMapping("/api/prenotazioni")
@RequiredArgsConstructor
public class PrenotazioneController {

    private final PrenotazioneService service;

    @PostMapping
    public ResponseEntity<PrenotazioneRicevutaDto> create(@Valid @RequestBody PrenotazioneRequest request) {
        var saved = service.create(request);
        var result = new PrenotazioneRicevutaDto(
                saved.getId(),
                saved.getStato(),
                saved.getDataOra(),
                saved.getTipoOrdine(),
                saved.getNumeroTavolo(),
                saved.getDettaglioOrdine(),
                saved.getTotaleStimato());
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping("/tavoli-occupati")
    public List<String> occupiedTables(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime ora) {
        return service.findOccupiedTables(data, ora);
    }
}
