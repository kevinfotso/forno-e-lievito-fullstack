package com.ristorante.webapp.repository;

import com.ristorante.webapp.entity.RichiestaContatto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RichiestaContattoRepository extends JpaRepository<RichiestaContatto, Long> {
    List<RichiestaContatto> findTop100ByOrderByRicevutaIlDesc();
}
