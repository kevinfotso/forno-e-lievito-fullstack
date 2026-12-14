package com.ristorante.webapp.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;


@Entity
@Table(name = "categorie")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Il nome è obbligatorio")
    @Size(max = 100, message = "Nome max 100 caratteri")
    @Column(nullable = false, unique = true)
    private String nome;

    @Column(columnDefinition = "TEXT")
    private String descrizione;

    @Column(nullable = false)
    @Builder.Default
    private Boolean attivo = true;

    @Column(updatable = false)
    private LocalDateTime creatoIl;

    private LocalDateTime aggiornatoIl;

    // Relazione one-to-many con Prodotto
    @OneToMany(mappedBy = "categoria", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Prodotto> prodotti;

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