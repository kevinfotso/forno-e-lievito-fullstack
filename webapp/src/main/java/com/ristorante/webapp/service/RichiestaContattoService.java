package com.ristorante.webapp.service;

import com.ristorante.webapp.dto.ContattoRequest;
import com.ristorante.webapp.entity.RichiestaContatto;
import com.ristorante.webapp.repository.RichiestaContattoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RichiestaContattoService {

    private final RichiestaContattoRepository repository;

    @Transactional
    public RichiestaContatto create(ContattoRequest request) {
        return repository.save(RichiestaContatto.builder()
                .nome(request.nome().trim())
                .email(request.email().trim())
                .messaggio(request.messaggio().trim())
                .build());
    }

    @Transactional(readOnly = true)
    public List<RichiestaContatto> findRecent() {
        return repository.findTop100ByOrderByRicevutaIlDesc();
    }
}
