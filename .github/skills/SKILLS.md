---
name: SKILLS
description: Standard di qualità, UX, accessibilità (WCAG), GDPR e best practice React/Three.js per il sito Forno & Lievito.
---

# Expert React Frontend & UI/UX Guidelines

Quando modifichi o crei componenti nel frontend (`frontend/src/`), rispetta rigorosamente queste regole:

## 1. Comunicazione e Brand Identity (Zero gergo tecnico)
- Non mostrare MAI nomi di tecnologie (React, Vite, Spring Boot, MariaDB, Docker, Three.js) nei testi visibili agli utenti.
- Usa un tono caldo, artigianale e gastronomico coerente con la pizzeria **Forno & Lievito**.
- Mantieni l'area amministrativa (`/admin`, `/login`) completamente nascosta dalla navigazione pubblica e dal footer.

## 2. Architettura React e Gestione Dati
- Separa sempre le chiamate HTTP in `src/services/` usando l'istanza Axios centralizzata (`src/api/client.js`).
- Non eseguire chiamate verso endpoint protetti se non è presente il token JWT in `localStorage`.
- Gestisci sempre gli stati `loading`, `error` e fallback sicuro su `mockData.js`.
- Supporta sempre le 3 lingue (`it`, `fr`, `en`) tramite il hook `useLanguage()` e il dizionario `src/i18n/translations.js`, senza lasciare stringhe hardcoded.

## 3. Animazioni, 3D e Performance
- Usa `framer-motion` con transizioni fluide (`viewport={{ once: true }}`) senza appesantire lo scroll.
- Nei componenti 3D (`@react-three/fiber`), usa materiali PBR realistici (`roughness`, `bumpMap`, `ContactShadows`) e mantieni controlli camera intuitivi per l'utente.

## 4. Accessibilità (WCAG) e Conformità (GDPR)
- Assicura un contrasto elevato tra testo e sfondo (evita testo bianco su sfondo chiaro).
- Aggiungi attributi `aria-label` sui pulsanti icona, selettori di lingua e controlli interattivi.
- Garantisci che i form abbiano `<label>` associati, validazione chiara e collegamenti funzionanti a `/privacy` e `/cookie`.