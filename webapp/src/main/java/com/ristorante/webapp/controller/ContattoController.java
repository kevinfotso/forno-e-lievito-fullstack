package com.ristorante.webapp.controller;

import com.ristorante.webapp.dto.ContattoRequest;
import com.ristorante.webapp.service.RichiestaContattoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/contatti")
@RequiredArgsConstructor
public class ContattoController {

    private final RichiestaContattoService service;

    @PostMapping
    public ResponseEntity<Map<String, Long>> create(@Valid @RequestBody ContattoRequest request) {
        var saved = service.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", saved.getId()));
    }
}
