package com.ristorante.webapp.dto;

import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProdottoDto {
    private Long id;

    @NotBlank
    @Size(max = 150)
    private String nome;

    private String sku;
    private String descrizione;
    @Size(max = 2048)
    private String immagineUrl;

    @NotNull
    @DecimalMin("0.01")
    private BigDecimal prezzo;

    @Min(0)
    private Integer giacenza;

    private Boolean attivo;

    @NotNull(message = "La categoria è obbligatoria")
    private Long categoriaId; // riceve solo l'ID, non l'intera categoria

    private String categoriaNome; // risposta: nome della categoria denormalizzato
    private LocalDateTime creatoIl;
    private LocalDateTime aggiornatoIl;
}
