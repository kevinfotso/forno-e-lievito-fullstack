package com.ristorante.webapp.service;

import com.ristorante.webapp.dto.ProdottoDto;
import com.ristorante.webapp.entity.*;
import com.ristorante.webapp.exception.ResourceNotFoundException;
import com.ristorante.webapp.mapper.ProdottoMapper;
import com.ristorante.webapp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProdottoService {

    private final ProdottoRepository prodottoRepository;
    private final CategoriaRepository categoriaRepository;
    private final ProdottoMapper mapper;

    public Page<ProdottoDto> search(String nome, Long categoriaId, Boolean attivo,
                                     BigDecimal prezzoMin, BigDecimal prezzoMax,
                                     Pageable pageable) {
        return prodottoRepository.search(nome, categoriaId, attivo, prezzoMin, prezzoMax, pageable)
                .map(mapper::toDto);
    }

    public ProdottoDto findById(Long id) {
        return prodottoRepository.findById(id)
                .map(mapper::toDto)
                .orElseThrow(() -> new ResourceNotFoundException("Prodotto non trovato: " + id));
    }

    @Transactional
    public ProdottoDto create(ProdottoDto dto) {
        Categoria categoria = categoriaRepository.findById(dto.getCategoriaId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoria non trovata"));

        Prodotto prodotto = Prodotto.builder()
                .nome(dto.getNome())
                .sku(dto.getSku())
                .descrizione(dto.getDescrizione())
                .immagineUrl(dto.getImmagineUrl())
                .prezzo(dto.getPrezzo())
                .giacenza(dto.getGiacenza() != null ? dto.getGiacenza() : 0)
                .attivo(true)
                .categoria(categoria)
                .build();

        return mapper.toDto(prodottoRepository.save(prodotto));
    }

    @Transactional
    public ProdottoDto update(Long id, ProdottoDto dto) {
        Prodotto existing = prodottoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prodotto non trovato: " + id));

        mapper.updateEntity(dto, existing);

        if (!existing.getCategoria().getId().equals(dto.getCategoriaId())) {
            Categoria nuovaCategoria = categoriaRepository.findById(dto.getCategoriaId())
                    .orElseThrow(() -> new ResourceNotFoundException("Categoria non trovata"));
            existing.setCategoria(nuovaCategoria);
        }

        return mapper.toDto(prodottoRepository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!prodottoRepository.existsById(id)) {
            throw new ResourceNotFoundException("Prodotto non trovato: " + id);
        }
        prodottoRepository.deleteById(id);
    }

    @Transactional
    public ProdottoDto aggiornaGiacenza(Long id, int quantita) {
        Prodotto p = prodottoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prodotto non trovato"));
        p.setGiacenza(Math.max(0, p.getGiacenza() + quantita));
        return mapper.toDto(prodottoRepository.save(p));
    }
}
