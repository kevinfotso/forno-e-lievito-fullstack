package com.ristorante.webapp.service;

import com.ristorante.webapp.dto.CategoriaDto;
import com.ristorante.webapp.entity.Categoria;
import com.ristorante.webapp.exception.ResourceNotFoundException;
import com.ristorante.webapp.mapper.CategoriaMapper;
import com.ristorante.webapp.repository.CategoriaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor // Lombok inietta le dipendenze via costruttore
@Transactional(readOnly = true)
public class CategoriaService {

    private final CategoriaRepository repository;
    private final CategoriaMapper mapper;

    public Page<CategoriaDto> findAll(String search, Boolean attivo, Pageable pageable) {
        Page<Categoria> page;
        if (attivo != null) {
            page = repository.findByNomeContainingIgnoreCaseAndAttivo(
                    search != null ? search : "", attivo, pageable);
        } else {
            page = repository.findByNomeContainingIgnoreCase(
                    search != null ? search : "", pageable);
        }
        return page.map(mapper::toDto);
    }

    public CategoriaDto findById(Long id) {
        Categoria cat = repository.findByIdWithProdotti(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria non trovata: " + id));
        return mapper.toDto(cat);
    }

    @Transactional
    public CategoriaDto create(CategoriaDto dto) {
        if (repository.existsByNomeIgnoreCase(dto.getNome())) {
            throw new IllegalArgumentException("Categoria già esistente: " + dto.getNome());
        }
        Categoria saved = repository.save(mapper.toEntity(dto));
        return mapper.toDto(saved);
    }

    @Transactional
    public CategoriaDto update(Long id, CategoriaDto dto) {
        Categoria existing = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria non trovata: " + id));
        repository.findByNomeIgnoreCase(dto.getNome())
                .filter(category -> !category.getId().equals(id))
                .ifPresent(category -> {
                    throw new IllegalArgumentException("Categoria già esistente: " + dto.getNome());
                });
        mapper.updateEntity(dto, existing);
        return mapper.toDto(repository.save(existing));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Categoria non trovata: " + id);
        }
        repository.deleteById(id);
    }

    @Transactional
    public CategoriaDto toggleAttivo(Long id) {
        Categoria cat = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria non trovata: " + id));
        cat.setAttivo(!cat.getAttivo());
        return mapper.toDto(repository.save(cat));
    }
}
