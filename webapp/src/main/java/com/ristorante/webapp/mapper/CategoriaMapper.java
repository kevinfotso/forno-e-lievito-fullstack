package com.ristorante.webapp.mapper;

import com.ristorante.webapp.dto.CategoriaDto;
import com.ristorante.webapp.entity.Categoria;
import org.springframework.stereotype.Component;

@Component
public class CategoriaMapper {

    public CategoriaDto toDto(Categoria entity) {
        return CategoriaDto.builder()
                .id(entity.getId())
                .nome(entity.getNome())
                .descrizione(entity.getDescrizione())
                .attivo(entity.getAttivo())
                .creatoIl(entity.getCreatoIl())
                .numeroProdotti(entity.getProdotti() != null
                        ? entity.getProdotti().size() : 0)
                .build();
    }

    public Categoria toEntity(CategoriaDto dto) {
        return Categoria.builder()
                .nome(dto.getNome())
                .descrizione(dto.getDescrizione())
                .attivo(dto.getAttivo() != null ? dto.getAttivo() : true)
                .build();
    }

    public void updateEntity(CategoriaDto dto, Categoria entity) {
        entity.setNome(dto.getNome());
        entity.setDescrizione(dto.getDescrizione());
        if (dto.getAttivo() != null) entity.setAttivo(dto.getAttivo());
    }
}
