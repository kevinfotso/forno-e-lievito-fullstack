package com.ristorante.webapp.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "prodotti")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Prodotto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Il nome prodotto è obbligatorio")
    @Size(max = 150)
    @Column(nullable = false)
    private String nome;

    @Column(unique = true)
    private String sku; // Stock Keeping Unit -- codice univoco prodotto

    @Column(columnDefinition = "TEXT")
    private String descrizione;

    @Column(length = 2048)
    private String immagineUrl;

    @NotNull
    @DecimalMin(value = "0.0", inclusive = false)
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal prezzo;

    @Min(0)
    @Column(nullable = false)
    @Builder.Default
    private Integer giacenza = 0;

    @Column(nullable = false)
    @Builder.Default
    private Boolean attivo = true;

    // Many-to-one: molti prodotti appartengono a una categoria
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(updatable = false)
    private LocalDateTime creatoIl;

    private LocalDateTime aggiornatoIl;

    @PrePersist
    protected void onCreate() {
        creatoIl = LocalDateTime.now();
        aggiornatoIl = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        aggiornatoIl = LocalDateTime.now();
    }
}
