# Forno & Lievito | Full-Stack Artisan Pizzeria & Multi-LLM AI Assistant

<div align="center">

![Java](https://img.shields.io/badge/Java-25%20LTS-orange?style=for-the-badge&logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4+-brightgreen?style=for-the-badge&logo=springboot)
![Spring AI](https://img.shields.io/badge/Spring%20AI-Google%20Gemini%20%7C%20OpenAI-blue?style=for-the-badge&logo=spring)
![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)
![Three.js](https://img.shields.io/badge/Three.js-3D%20Customizer-black?style=for-the-badge&logo=threedotjs)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=for-the-badge&logo=tailwind-css)
![Docker Compose](https://img.shields.io/badge/Docker%20Compose-Containerized-2496ED?style=for-the-badge&logo=docker)

*An enterprise-grade, full-stack artisan pizzeria web application featuring interactive 3D pizza configuration, table reservations, multilingual support, and an advanced multimodal AI culinary assistant.*

</div>

---

## 📖 Overview

**Forno & Lievito** is a state-of-the-art web application designed for a modern artisan pizzeria. Combining traditional Italian culinary excellence with cutting-edge software engineering, the platform delivers an immersive customer experience and robust administrative management tools.

Developed as part of an advanced enterprise web development curriculum, this project showcases modern Java micro-services, reactive streaming architectures, secure JWT authentication, and deep integration with Generative AI models via Spring AI.

---

## 🏛️ Architecture & Tech Stack

- **Backend**: Java 25 LTS, Spring Boot, Spring Security (Stateless JWT Authentication), Spring AI (`spring-ai-google-genai`, `spring-ai-openai`, WebFlux SSE streaming, Apache Tika document parsing), Spring Data JPA, Validation.
- **Frontend**: React 19, Vite, Three.js (`@react-three/fiber`, `@react-three/drei`) for 3D interactive pizza customization, Tailwind CSS for styling, Lucide React icons, and internationalization (`IT / FR / EN`).
- **Database & Persistence**: MariaDB 11.4 with automated health checks, connection pooling, and secure non-root container configuration.
- **Infrastructure & Deployment**: Docker Compose, multi-stage Docker builds, Nginx as a reverse proxy and static asset server.

---

## ✨ Key Features

1. **🍕 3D Pizza Customizer**: Interactive 3D visualization built with Three.js allowing customers to customize crusts, sauces, and toppings in real time.
2. **🪑 Interactive Table Reservations**: Visual floor plan selection and instant table booking with reservation status tracking.
3. **🛒 Takeaway Orders**: Seamless menu browsing across categories, cart management, and order submission.
4. **🌐 Multilingual Interface**: Full localization supporting Italian (`IT`), French (`FR`), and English (`EN`).
5. **🔒 Secure Admin Dashboard**: Protected management console for menu items, categories, customer inquiries, and table reservations.
6. **🤖 Multimodal AI Culinary Assistant**: Powered by Spring AI with Google Gemini / OpenAI integration:
   - Real-time Server-Sent Events (SSE) streaming responses.
   - Multimodal capabilities and document analysis (PDF/DOCX support via Apache Tika).
   - Conversational assistant for menu recommendations and allergen inquiries.

---

## 🚀 Quick Start

### Prerequisites
- Docker Desktop with Docker Compose enabled.
- Java 25 & Maven (optional, if running backend tests locally).

### Installation & Execution

1. **Clone the repository and copy the environment template**:
   ```powershell
   git clone https://github.com/your-username/progetto-ristorante-api-ep3.git
   cd progetto-ristorante-api-ep3
   Copy-Item .env.example .env
   ```

2. **Configure your `.env` file**:
   Open `.env` in your editor and provide secure credentials for MariaDB, admin user, JWT secret, and your API keys (`GOOGLE_API_KEY` / `OPENAI_API_KEY`):
   ```env
   MARIADB_DATABASE=ristorante_db
   MARIADB_USER=bistrot_app
   MARIADB_PASSWORD=your_secure_database_password
   MARIADB_ROOT_PASSWORD=your_secure_root_password
   ADMIN_USERNAME=staff
   ADMIN_PASSWORD=your_secure_admin_password
   JWT_SECRET=your_jwt_secret_at_least_32_bytes_long_here
   GOOGLE_API_KEY=your_google_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   ```

3. **Build and start the containerized environment**:
   ```powershell
   docker compose config
   docker compose up -d --build
   ```

4. **Access the Application**:
   - **Frontend & Public API**: Open `http://localhost:8080` (Nginx proxies API requests to the Spring Boot backend).
   - **Backend Health Check**: `http://localhost:8081/actuator/health` (or internal container network).

5. **Stop containers (preserving database volume)**:
   ```powershell
   docker compose down
   ```

---

## 🧪 Testing

To run the backend test suite (using an in-memory H2 database and test security configuration):
```powershell
mvn -f webapp\pom.xml test
```

---

## 🗺️ Roadmap & Next Steps

- [x] Full-stack architecture setup with Spring Boot 3 & React 19.
- [x] Secure authentication, database persistence, and Dockerization.
- [x] Three.js 3D pizza builder and multilingual frontend.
- [x] Multi-LLM Spring AI integration with streaming chat.
- [ ] **Current Focus (Lesson 17)**: Integration of a **RAG (Retrieval-Augmented Generation)** system with vector database storage for enhanced context-aware culinary assistant responses.

---

## 📄 License

This project is developed for educational and professional portfolio purposes.

