package com.ristorante.webapp.mapper;

import com.ristorante.webapp.dto.ProdottoDto;
import com.ristorante.webapp.entity.Prodotto;
import org.springframework.stereotype.Component;
@Component
public class ProdottoMapper {

    public ProdottoDto toDto(Prodotto entity) {
        return ProdottoDto.builder()
                .id(entity.getId())
                .nome(entity.getNome())
                .sku(entity.getSku())
                .descrizione(entity.getDescrizione())
                .immagineUrl(entity.getImmagineUrl())
                .prezzo(entity.getPrezzo())
                .giacenza(entity.getGiacenza())
                .attivo(entity.getAttivo())
                .categoriaId(entity.getCategoria().getId())
                .categoriaNome(entity.getCategoria().getNome())
                .creatoIl(entity.getCreatoIl())
                .aggiornatoIl(entity.getAggiornatoIl())
                .build();
    }

    public void updateEntity(ProdottoDto dto, Prodotto entity) {
        entity.setNome(dto.getNome());
        entity.setSku(dto.getSku());
        entity.setDescrizione(dto.getDescrizione());
        entity.setImmagineUrl(dto.getImmagineUrl());
        entity.setPrezzo(dto.getPrezzo());
        if (dto.getGiacenza() != null) entity.setGiacenza(dto.getGiacenza());
        if (dto.getAttivo() != null) entity.setAttivo(dto.getAttivo());
    }
}
