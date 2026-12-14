package com.ristorante.webapp.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategoriaDto {
    private Long id;

    @NotBlank(message = "Il nome è obbligatorio")
    @Size(max = 100)
    private String nome;

    private String descrizione;
    private Boolean attivo;
    private LocalDateTime creatoIl;
    private Integer numeroProdotti; // campo calcolato -- non esiste nell'entity
}
