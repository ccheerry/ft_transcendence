*This project has been created as part of the 42 curriculum by alvamart, acerezo-, mpico-bu, ssousmat, igsanche.*

# Geometry Dash - Infinite Edition (ft_transcendence)

## Description

A full-stack web platform built around an infinite, procedurally generated Geometry Dash game. The project combines a 2D Canvas game engine with user authentication, a gamification system, an AI-powered assistant, blockchain score storage on Avalanche, and enterprise-grade security through a WAF and secret management with HashiCorp Vault.

## Final grade

![Grade](https://i.imgur.com/LQRaa4H.png "Grade")

**3/3 evaluators classified as outstanding project**

## Key features

- Geometry Dash game with Canvas 2D engine featuring duel (1v1 split-screen) and solo modes
- Infinite procedural level generation with dynamic obstacles and terrain height changes
- JWT + bcrypt authentication with Google OAuth 2.0 integration
- Streaming AI assistant (Groq / Llama 3.3 70B) with game-aware tools
- Full gamification: XP, 100 levels, daily streaks, 12 unlockable achievements and badges
- Blockchain score storage on Avalanche C-Chain via Solidity smart contracts
- Apache + ModSecurity WAF and HashiCorp Vault for secret management
- GDPR compliance: data export (JSON/CSV) and account deletion with email-verified tokens
- Internationalization in 3 languages (Spanish, English, French)
- Game analytics dashboard with match history, timeline charts and difficulty filters
- Privacy Policy and Terms of Service pages

---

## Instructions

### Prerequisites

- **Docker** >= 24.0
- **Docker Compose** >= 2.0
- **Make**
- **Git**

### Environment setup

1. Clone the repository:
```bash
git clone https://github.com/ccheerry/ft_transcendence
cd ft_transcendence
```

2. Create `srcs/.env` following the .env.example

3. Create `srcs/db.env` with the database credentials:
```env
MARIADB_DATABASE=app
MARIADB_USER=app
MARIADB_PASSWORD=<db-password>
MARIADB_ROOT_PASSWORD=<root-password>
```

### Running the project

Build and start all services with a single command:

```bash
make up
```

Then open **https://localhost:1443** in your browser.

### Available commands

| Command | Description |
|---------|-------------|
| `make up` | Build and start all containers (detached) |
| `make attach` | Build and start with visible logs (foreground) |
| `make down` | Stop and remove containers |
| `make down_vol` | Stop, remove containers and volumes |
| `make re` | Full rebuild (down + up) |
| `make re_vol` | Full rebuild with fresh volumes |

---

## Resources

### References

| Resource | Description |
|----------|-------------|
| [React documentation](https://react.dev) | Frontend framework |
| [FastAPI documentation](https://fastapi.tiangolo.com) | Backend framework |
| [MariaDB documentation](https://mariadb.org/documentation/) | Relational database |
| [HashiCorp Vault docs](https://developer.hashicorp.com/vault/docs) | Secrets management |
| [ModSecurity reference](https://owasp.org/www-project-modsecurity-core-rule-set/) | WAF rule set |
| [Groq API docs](https://console.groq.com/docs) | LLM inference API |
| [smolagents docs](https://huggingface.co/docs/smolagents) | AI agent framework |
| [Web3.py docs](https://web3py.readthedocs.io) | Ethereum/Avalanche interaction |
| [Avalanche developer docs](https://docs.avax.network/) | Blockchain network |
| [Authlib docs](https://docs.authlib.org) | OAuth 2.0 library |
| [Canvas API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) | 2D game rendering |
| [Server-Sent Events (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) | Streaming responses |

### AI usage

AI tools were used during development for the following tasks:

- **Debugging and troubleshooting**: Diagnosing Docker networking issues, CORS configuration, ModSecurity false positives, SSL certificate chain problems and pentesting.
- **Translation support**: Helping translate UI strings to French for the i18n system, reviewed by team members.
- **Documentation**: Helping the team learn to use new technologies needed for this project as well as helping us document in an organized way our workflow.

---

## Team Information

| Member | Login 42 | Role(s) | Responsibilities |
|--------|----------|---------|------------------|
| Álvaro Martín Falagñan | `alvamart` | Tech Lead / Developer | Backend architecture, API design, JWT middleware, gamification system, AI assistant, OAuth integration |
| Álvaro Cerezo Lledó | `acerezo-` | Developer | Game engine improvements, UX features, gamification system, procedural generation, duel game mode, game themes, legal pages |
| Mario Pico Busquier | `mpico-bu` | PO / Developer | Frontend foundation, non-game UI pages, friend system, i18n system, procedural generation, profile page |
| Simon Sousmatzian Rodríguez | `ssousmat` | Developer | Database management, data visualization, database scheme, statistics |
| Ignacio Sánchez Ferrero | `igsanche` | PM / Developer | Infrastructure and security (WAF, Vault, SSL/TLS, Docker networking), blockchain integration |

---

## Project Management

- **Work distribution**: Each team member owned complete modules end-to-end (backend, frontend, security, game engine, infrastructure), ensuring clear ownership and accountability.
- **Task tracking**: Feature branches merged into main via pull requests, google sheets for module progress.
- **Communication**: Whatsapp and Discord group chat where weekly meetings took place.
- **Code reviews**: Pull requests reviewed by at least one other team member before merging to main.
- **Version control**: Git with conventional commit messages, feature branches per module, all team members contributing commits.

---

## Technical Stack

### Frontend
- **React 18** with Vite as bundler and dev server
- **React Router DOM** for SPA client-side routing
- **Canvas 2D API** for the game engine (rendering, physics, collisions)
- **React Context API** for global state management (auth, i18n, gamification, game settings)
- **Nginx** as production server for the built SPA

**Justification**: React was chosen for its mature ecosystem, hooks system for managing complex game state, and extensive community support. Vite provides fast HMR during development.

### Backend
- **FastAPI** (Python 3.11) with Uvicorn ASGI server
- **PyJWT** for JWT token authentication (HS256)
- **bcrypt** for password hashing
- **Authlib** for Google OAuth 2.0 integration
- **smolagents** + **Groq API** for the AI agent with tool calling
- **Web3.py** + **eth-account** for Avalanche blockchain interaction
- **mysql-connector-python** for database access

**Justification**: FastAPI was chosen for its native async support, automatic OpenAPI documentation, Pydantic validation, and first-class support for streaming responses (SSE) needed by the AI assistant.

### Database
- **MariaDB** (latest stable, via Docker)

**Justification**: MariaDB provides MySQL compatibility, solid performance for relational queries, and is well-supported in Docker environments. The relationships between users, games, stats, achievements, and friendships require a well-defined relational schema with foreign keys and triggers.

### Security
- **Apache + ModSecurity** as Web Application Firewall (WAF) with request/response inspection
- **HashiCorp Vault** for encrypted secret storage (credentials, JWT key, API keys)
- **SSL/TLS** with self-signed certificates from a custom Certificate Authority (caPapata)

### Blockchain
- **Avalanche C-Chain** (testnet) for immutable score storage
- **Solidity** smart contract deployed on the testnet
- **Web3.py** for backend-to-blockchain communication

### Other
- **Docker** + **Docker Compose** for multi-service orchestration (7 containers)
- **Groq** with Llama 3.3 70B model for AI inference

---

## Database Schema

```
┌──────────────┐        ┌───────────────────┐        ┌──────────────────┐
│    users     │        │      stats        │        │      games       │
├──────────────┤        ├───────────────────┤        ├──────────────────┤
│ id       PK  │───┐    │ id            PK  │        │ id           PK  │
│ email    UQ  │   ├──> │ user_id    FK,UQ  │        │ user_id      FK  │◄─┐
│ username     │   │    │ best_score        │        │ score            │  │
│ password     │   │    │ best_time_seconds │        │ duration_seconds │  │
│ sub      UQ  │   │    │ max_speed_reached │        │ jumps            │  │
│ picture      │   │    │ total_score       │        │ double_jump_flag │  │
└──────────────┘   │    │ total_jumps       │        │ double_jumps     │  │
                   │    │ total_double_jumps│        │ max_speed_reached│  │
                   │    │ total_time_played │        │ difficulty ENUM  │  │
                   │    │ games             │        │ created_at       │  │
                   │    │ games_double_jump │        └──────────────────┘  │
                   │    │ average_score GEN │              ▲               │
                   │    │ average_dj    GEN │              │               │
                   │    └───────────────────┘        TRIGGER:              │
                   │                              after_game_insert        │
                   │                           (auto-updates stats)        │
                   │                                                       │
                   │    ┌───────────────────┐        ┌──────────────────┐  │
                   ├──> │user_gamification  │        │  achievements    │  │
                   │    ├───────────────────┤        ├──────────────────┤  │
                   │    │ id            PK  │        │ id           PK  │  │
                   │    │ user_id    FK,UQ  │        │ name             │  │
                   │    │ best_score        │        │ description      │  │
                   │    │ current_streak    │        │ badge_icon       │  │
                   │    │ xp                │        │ xp_reward        │  │
                   │    │ total_games       │        │ category ENUM    │  │
                   │    │ total_score       │        │ threshold        │  │
                   │    │ level             │        └──────────────────┘  │
                   │    │ last_played       │               │              │
                   │    └───────────────────┘               │              │
                   │                                        │              │
                   │    ┌───────────────────┐        ┌──────┴───────────┐  │
                   ├──> │   friendships     │        │user_achievements │  │
                   │    ├───────────────────┤        ├──────────────────┤  │
                   │    │ id            PK  │        │ id           PK  │  │
                   │    │ user_id       FK  │        │ user_id      FK  │──┘
                   │    │ friend_id     FK  │        │ achievement_id FK│
                   │    │ UQ(user,friend)   │        │ unlocked_at      │
                   │    └───────────────────┘        │ UQ(user,ach)     │
                   │                                 └──────────────────┘
                   │    ┌───────────────────┐
                   └──> │   gdpr_tokens     │        ┌──────────────────┐
                        ├───────────────────┤        │leaderboard (VIEW)│
                        │ id            PK  │        ├──────────────────┤
                        │ user_id       FK  │        │ JOIN users+stats │
                        │ token         UQ  │        │ ORDER BY         │
                        │ operation_type    │        │   best_score DESC│
                        │ created_at        │        └──────────────────┘
                        │ expires_at        │
                        │ used              │
                        │ used_at           │
                        └───────────────────┘
```

### Tables

| Table | Purpose | Key fields |
|-------|---------|------------|
| `users` | Registered users | `id` INT PK, `email` VARCHAR(255) UQ, `username` VARCHAR(100), `password` VARCHAR(255) bcrypt, `sub` VARCHAR(255) UQ (OAuth ID), `picture` TEXT |
| `stats` | Aggregated per-user statistics | `user_id` INT FK UQ, `best_score` INT, `total_score` INT, `total_jumps` INT, `games` INT, `average_score` INT (generated) |
| `games` | Individual match history | `user_id` INT FK, `score` INT, `duration_seconds` INT, `jumps` INT, `double_jump_flag` BOOL, `difficulty` ENUM(Easy,Normal,Hard), `created_at` TIMESTAMP |
| `user_gamification` | XP and progression | `user_id` INT FK UQ, `xp` INT, `level` INT, `current_streak` INT, `total_games` INT, `last_played` TIMESTAMP |
| `achievements` | Achievement definitions (12 seeded) | `name` VARCHAR(100), `badge_icon` VARCHAR(255), `xp_reward` INT, `category` ENUM(score,games,total,level), `threshold` INT |
| `user_achievements` | Unlocked achievements per user | `user_id` INT FK, `achievement_id` INT FK, `unlocked_at` TIMESTAMP, UQ(user_id, achievement_id) |
| `friendships` | Friend relationships | `user_id` INT FK, `friend_id` INT FK, UQ(user_id, friend_id) |
| `gdpr_tokens` | GDPR verification tokens | `token` VARCHAR(255) UQ, `operation_type` ENUM(export,deletion), `expires_at` TIMESTAMP, `used` BOOL |
| `leaderboard` | SQL VIEW joining users + stats | Ordered by best_score DESC, best_time_seconds DESC, average_score DESC, games DESC |

### Trigger

`after_game_insert`: Automatically updates the `stats` table when a new row is inserted into `games`, calculating best score, totals, averages, and incrementing game counters using `ON DUPLICATE KEY UPDATE`.

---

## Features List

| Feature | Team member(s) | Description |
|---------|----------------|-------------|
| Registration and login | alvamart, mpico-bu, ssousmat | Form-based authentication with bcrypt password hashing and JWT token issuance |
| Google OAuth 2.0 | alvamart, mpico-bu | One-click login via Google using Authlib; stores Google sub ID and profile picture |
| User profiles | alvamart, mpico-bu, acerezo- | View and edit username, email, password, and profile photo |
| Friends system | mpico-bu | Search users, add/remove friends, view online status and best scores |
| Geometry Dash | acerezo-, mpico-bu | Canvas 2D game with physics engine, single/double jump, spike obstacles, speed scaling, 1v1 split screen |
| Procedural map generation | acerezo-, mpico-bu | Infinite terrain generation with safety zones, height transitions, and speed-dependent obstacle density |
| Visual themes | acerezo- | 3 themes: Classic, Neon and Retro |
| Difficulty settings | acerezo- | Easy (0.7x speed), Normal (1.0x), Hard (1.3x) with physics adjustments; double jump toggle |
| Leaderboard | alvamart, ssousmat | Global top 10 players ranked by best score |
| Gamification (XP/levels) | acerezo-, alvamart, ssousmat | XP system with 100 progressive levels and daily streak multipliers |
| Achievements and badges | acerezo-, alvamart | 12 unlockable achievements across 4 categories with XP rewards (50-500 XP) |
| Analytics dashboard | ssousmat | Match history with date/score/difficulty filters, timeline charts, difficulty distribution |
| AI assistant | alvamart | Streaming chatbot via SSE using Groq/Llama 3.3 70B with 6 game-aware tools |
| Blockchain scores | igsanche | Automatic score submission to Avalanche C-Chain smart contract after each game |
| WAF + ModSecurity | igsanche | Apache reverse proxy with request/response inspection, DoS protection, audit logging |
| HashiCorp Vault | igsanche | Encrypted storage for database credentials, JWT secret, and API keys |
| GDPR compliance | mpico-bu | Data export (JSON/CSV) and account deletion with 24h email-verified tokens via SMTP |
| Internationalization (i18n) | mpico-bu | 3 complete languages (ES/EN/FR) with 500+ translation keys across 16 namespaces |
| Privacy Policy and ToS | acerezo- | Full legal page with relevant content and usage terms |

---

## Modules

### Point summary

| Category | Module | Type | Pts | Member(s) |
|----------|--------|------|-----|-----------|
| Web | Frontend + backend framework (React + FastAPI) | Major | 2 | All |
| Web | Public API with secured access, rate limiting, documentation, and 5+ endpoints | Major | 2 | alvamart |
| User Management | Standard user management and authentication | Major | 2 | alvamart, acerezo-, ssousmat, mpico-bu |
| Cybersecurity | WAF/ModSecurity (hardened) + HashiCorp Vault | Major | 2 | igsanche |
| Artificial Intelligence | Complete LLM system interface (Groq streaming) | Major | 2 | alvamart, acerezo- |
| Blockchain | Store scores on the blockchain (Avalanche C-Chain) | Major | 2 | igsanche |
| Gaming | Complete web-based game (Geometry Dash) | Major | 2 | acerezo-, mpico-bu |
| Data & Analytics | Advanced analytics dashboard with data visualization | Major | 2 | ssousmat |
| Accessibility (i18n) | Multiple languages support (ES/EN/FR) | Minor | 1 | mpico-bu |
| Accessibility | Support for additional browsers | Minor | 1 | mpico-bu, acerezo- |
| User Management | Remote OAuth 2.0 authentication (Google) | Minor | 1 | mpico-bu, alvamart |
| User Management | Game statistics and match history | Minor | 1 | alvamart, ssousmat |
| Data & Analytics | User activity analytics and insights dashboard | Minor | 1 | ssousmat |
| Gaming | Game customization options (themes, difficulty) | Minor | 1 | acerezo- |
| Gaming | Gamification system (XP, achievements, badges, leaderboard) | Minor | 1 | acerezo-, alvamart, ssousmat |
| Data & Analytics | GDPR compliance (export, deletion) | Minor | 1 | mpico-bu |
| Modules of choice | Procedural map generation | Minor | 1 | mpico-bu, acerezo- |
| | | **Total** | **25** | |

### Module justifications

#### Major: Frontend + backend framework (Web) — 2 pts
- **Frontend**: React 18 with Vite, React Router DOM for SPA routing, Context API for global state (auth, i18n, gamification, game settings). 14+ page components and 10+ reusable UI components.
- **Backend**: FastAPI with modular routers for each domain (login, OAuth, users, stats, gamification, analytics, blockchain, chat). Async endpoints with Uvicorn ASGI server.
- **Integration**: REST API communication with JSON, JWT authentication in headers, streaming SSE for the AI assistant.

#### Major: Public API (Web) — 2 pts
- **Endpoints**: 27 REST endpoints across 8 route groups (login, OAuth, users, stats, gamification, analytics, blockchain, chat).
- **Authentication**: JWT-based access control using OAuth2PasswordBearer scheme. Protected endpoints require a valid Bearer token in the Authorization header.
- **Rate limiting**: IP-based request throttling middleware that returns HTTP 429 after exceeding the configured threshold, preventing abuse and DoS.
- **Documentation**: FastAPI automatic OpenAPI/Swagger documentation with endpoint schemas, request/response models, and interactive testing interface.
- **Design**: RESTful conventions with standard HTTP methods (GET, POST, DELETE), proper status codes (200, 400, 401, 404, 429), and consistent JSON response format using custom `Response`/`ResponseError` classes.

#### Major: Standard user management and authentication (User Management) — 2 pts
- **Registration**: Form-based signup with email validation (regex), username uniqueness check, password requirements (minimum 8 characters, alphanumeric), and bcrypt hashing with salt.
- **Login**: Credential verification against bcrypt hashes, JWT token issuance with user ID, username, and email claims (HS256 algorithm).
- **Profiles**: View and edit username, email, and password (with current password verification). Avatar upload via base64-encoded images stored in the database, with fallback to letter-based avatars.
- **Friends system**: Add and remove friends by username, search with autocomplete (LIKE query, filtered by existing friends and self), friends list with best score and online status indicator.
- **Online status**: Calculated from `last_played` timestamp — users active within the last 15 minutes are shown as online with a green indicator in the friends list.
- **OAuth integration**: Google OAuth 2.0 as an alternative registration/login path, automatically creating user accounts from Google profile data.

#### Major: WAF/ModSecurity + HashiCorp Vault (Cybersecurity) — 2 pts
- **WAF**: Apache 2 configured as a reverse proxy with ModSecurity enabled. Inspects request bodies (JSON, XML), limits request size (13MB), PCRE DoS protection with match limits, strict multipart validation, and audit logging of rejected requests.
- **Vault**: HashiCorp Vault deployed as an independent container (10.5.0.7) with a persistent volume. Stores database credentials, JWT secret, and API keys in an encrypted and isolated manner. The backend container depends on Vault to start (`depends_on`).
- **SSL/TLS**: All inter-service communication uses HTTPS with certificates signed by a custom CA (caPapata). TLS 1.2+ enforced.

#### Major: Complete LLM system interface (AI) — 2 pts
- **Model**: Llama 3.3 70B served via Groq API for fast inference.
- **Agent**: smolagents CodeAgent with 6 tools: game info, tips, developer contributions, player skill level, current time, and game rules.
- **Streaming**: Real-time responses via Server-Sent Events (SSE). The backend generates tokens word by word with a 30ms delay for a natural typing effect. The frontend consumes the stream with ReadableStream API.
- **Error handling**: 2-step limit to prevent infinite loops, graceful fallback if Groq is unavailable.

#### Major: Store scores on the blockchain (Blockchain) — 2 pts
- **Network**: Avalanche C-Chain testnet, chosen for EVM compatibility and low fees.
- **Smart contract**: Solidity contract with functions to add, query, and delete player scores (`addPlayerScore`, `getPlayerScore`, `getPlayers`, `getTournamentScores`, `deletePlayer`).
- **Integration**: Web3.py from the backend. Each completed game automatically submits the score to the contract. Transactions are signed with the server's private key (gas: 2M limit, 5 gwei).
- **Reliability**: Blockchain errors do not break the game save flow (non-critical path). Data on-chain is immutable and verifiable.

#### Major: Complete web-based game (Gaming) — 2 pts
- **Type**: Geometry Dash clone with infinite side-scrolling on Canvas 2D.
- **Physics**: Custom engine with gravity, velocity, collision detection, single and double jump with cooldown.
- **Modes**: Solo (single player) and Duel (1v1 live multiplayer split-screen).
- **Controls**: Keyboard (Space) for P1, Mouse/Touch for P2 in duel.
- **Scaling**: Speed increases with score based on defined thresholds. Difficulty adapts dynamically.
- **Rules**: Player dies upon colliding with spikes. Points are earned from distance traveled and obstacles cleared. In multiplayer, the last player alive wins.

#### Major: Advanced analytics dashboard with data visualization (Data & Analytics) — 2 pts
- **Charts**: Three distinct visualizations using the Recharts library — line chart (average score timeline with game count overlay), bar chart (top 10 games by score with difficulty color-coding), and pie chart (game distribution by difficulty).
- **Filtering**: Date range filters (all time, last 7 days, last 30 days, custom date range) and multi-select difficulty filters (Easy, Normal, Hard). Dynamic query construction sent to the backend.
- **Export**: Data export in three formats — JSON (complete analytics payload), CSV (structured tabular data), and PNG (screenshot of the dashboard via html2canvas).
- **Real-time**: Auto-refresh toggle with 1-second polling interval for live data updates during gameplay sessions.
- **Backend**: Dedicated `/api/analytics/graphs` endpoint returning aggregated per-user data with parameterized SQL queries, date filtering, and difficulty grouping.
- **Internationalization**: All dashboard labels, chart titles, filter options, and error messages translated in 3 languages (ES/EN/FR).

#### Minor: Multiple languages support (i18n) — 1 pt
- 3 complete languages: Spanish (ES), English (EN), French (FR).
- 16 translation namespaces with 500+ keys covering all user-facing text including full Privacy Policy and Terms of Service.
- Language switcher in the navigation bar; preference persisted in localStorage.

#### Minor: Support for additional browsers — 1 pt
- Tested and functional on Chrome, Firefox, Safari, and Edge (latest versions).
- Modern HTML5 standards: semantic markup, responsive viewport meta, UTF-8 charset.
- Canvas 2D API for game rendering is supported across all target browsers.
- Standard Web APIs used throughout: Fetch, localStorage, ReadableStream, FormData.
- CSS without vendor-specific hacks; responsive design adapts to different viewport sizes.

#### Minor: User activity analytics and insights dashboard — 1 pt
- Per-user game activity tracking with score, difficulty, and timestamp recorded for every completed game.
- Score trends over time displayed as a line chart with daily average aggregation.
- Top performance view showing the 10 best individual games ranked by score with difficulty labels.
- Difficulty distribution pie chart showing how the player's games are split across Easy, Normal, and Hard modes.
- Custom date range analysis to inspect activity during specific time periods.
- Data export functionality (JSON, CSV, PNG) for offline analysis of personal gaming insights.

#### Minor: Remote OAuth 2.0 authentication — 1 pt
- Google OAuth 2.0 via Authlib with scopes: email, openid, profile.
- Full flow: redirect to Google, user approval, callback handling, user upsert in DB, JWT token issuance.

#### Minor: Game statistics and match history — 1 pt
- Per-user tracking: wins, ranking, level, best score, total jumps, time played.
- Match history with date, score, duration, difficulty, and jump details.
- Leaderboard integration with global ranking.

#### Minor: Game customization options — 1 pt
- 3 visual themes: Classic (blue/white), Neon (bright with hue-rotate glow), Retro (pixel-art, muted colors).
- 3 difficulty levels: Easy (0.7x speed, floaty physics), Normal (1.0x, balanced), Hard (1.3x, snappy physics).
- Double jump toggle. Default options always available.

#### Minor: Gamification system — 1 pt
- XP system with 100 progressive levels and non-linear scaling.
- 12 unlockable achievements in 4 categories (score, games, total, level) with XP rewards (50-500 XP).
- Daily streak tracking that multiplies XP gain.
- Visual notifications (toasts) for level-ups and achievement unlocks, XP progress bars.
- Leaderboard sortable by XP and by score.

#### Minor: GDPR compliance — 1 pt
- User data export in JSON and CSV formats.
- Complete account deletion with confirmation.
- Email-verified tokens with 24-hour expiration via SMTP.
- Dedicated UI page for managing personal data.

#### Minor: Procedural map generation (Module of choice) — 1 pt

**Why this module was chosen**: The game needs infinite, replayable levels. Procedural generation adds variety without manually designing each level.

**Technical challenges addressed**:
- **Randomness vs playability balance**: Minimum/maximum distances between obstacles, safety margins before and after height changes, speed-dependent adjustments to prevent impossible sequences.
- **Height transitions**: Probabilistic function dependent on distance and speed, with clamped ground Y values between defined min/max limits.
- **Duel synchronization**: Deterministic generation per step (`STEP_DISTANCE`) integrated into both solo and duel game loop hooks for consistent behavior between players.
- **Performance**: Incremental generation — only creates segments needed to maintain a buffer ahead of the player (screen width + 200px), avoiding unnecessary per-frame calculations.

**Key code locations**:
- Generation algorithm: `srcs/requirements/react/src/components/game/logic/generation.js`
- Game constants: `srcs/requirements/react/src/components/game/constants.js`
- Solo game loop: `srcs/requirements/react/src/components/game/hooks/useGameLoop.js`
- Duel game loop: `srcs/requirements/react/src/components/game/hooks/useGameLoopDuel.js`

**Tunable parameters**: `STEP_DISTANCE`, `LEVEL_STEP_SIZE`, `MIN_OBSTACLE_GAP`, `MAX_OBSTACLE_GAP`, `SAFE_DISTANCE_AFTER_LEVEL_CHANGE`, `SAFE_DISTANCE_BEFORE_LEVEL_CHANGE`, `VELOCITY_THRESHOLDS`.

---

## Individual Contributions

### alvamart
- **Backend architecture**: Designed and developed the entire FastAPI backend with modular routers for each domain (login, users, stats, gamification, analytics, blockchain, chat).
- **Authentication middleware**: JWT token issuance and validation, bcrypt password hashing, protected route decorators.
- **OAuth integration**: Google OAuth 2.0 flow implementation with Authlib, session middleware, token handling and user upsert.
- **AI assistant**: Groq API integration, smolagents CodeAgent configuration with 6 custom tools, SSE streaming response generator.
- **Database schema**: Designed all 8 tables, the leaderboard view, and the `after_game_insert` trigger.
- **Challenges**: Synchronizing blockchain writes without blocking the game save flow (solved with non-critical path pattern); designing an XP curve that feels rewarding at all levels.

### acerezo-
- **Game engine improvements**: Enhanced the game loop, added UX polish, experience system frontend integration.
- **UI components**: NotificationToast (XP/level-up/achievement alerts), AchievementsPanel, BadgesDisplay, XPProgressBar.
- **Frontend pages**: Contributed to multiple page components and navigation structure.
- **Visual themes**: 3 distinct themes (Classic, Neon, Retro) with differentiated visual effects.
- **Gamification system**: XP calculation engine, 100-level progression curve, daily streak logic, automatic achievement unlocking.
- **Achievements and badges**: 12 achievements with trigger-based unlocking across 4 categories, badge display system.
- **Legal pages**: Full Privacy Policy and Terms of Service with translated content in all 3 languages.
- **Challenges**: Implementing real-time text streaming in React with ReadableStream API while maintaining responsive UI state updates.

### mpico-bu
- **Frontend foundation**: Built the base React application structure, routing setup, and non-game UI pages.
- **Friends system**: User search interface, add/remove friend actions, online status display, best score comparison.
- **Procedural generation**: Designed and implemented the infinite terrain and obstacle generation algorithm with safety zones, speed-dependent density, and level transition logic.
- **Game engine**: Physics system (gravity, velocity, collisions), core game loop, Canvas 2D rendering pipeline.
- **OAuth integration**: Google OAuth 2.0 flow implementation with Authlib, session middleware, token handling and user upsert.
- **i18n system**: 500+ translation keys organized in 16 namespaces for ES/EN/FR with language switcher and localStorage persistence.
- **GDPR compliance**: Data export in JSON/CSV, account deletion flow, SMTP email integration for token-based verification with 24h expiry.
- **Challenges**: Synchronizing two independent players on the same canvas with separate physics, controls, and game-over states.

### ssousmat
- **Database management**: MariaDB setup, data integrity, query optimization.
- **Database schema**: Designed all 8 tables, the leaderboard view, and the `after_game_insert` trigger.
- **Statistics and data visualization**: Stats endpoints, leaderboard queries, data aggregation.
- **Analytics dashboard**: Backend endpoints for game history, timeline aggregation by date, difficulty distribution queries.
- **Challenges**: Ensuring data consistency between the stats aggregate table and individual game records via the database trigger.

### igsanche
- **Docker infrastructure**: Docker Compose configuration, container networking, volume management, Dockerfiles.
- **WAF/ModSecurity**: Configured Apache as a reverse proxy with ModSecurity enabled for request/response inspection, DoS protection, multipart validation, and audit logging.
- **HashiCorp Vault**: Deployed Vault as an isolated Docker service with persistent storage, configured secret injection for the backend.
- **Blockchain integration**: Web3.py setup, Avalanche C-Chain interaction, automatic score submission after each game, transaction signing and error handling.
- **SSL/TLS infrastructure**: Generated certificates with custom CA (caPapata), configured TLS 1.2+ across all services, managed the certificate chain of trust.
- **Challenges**: Configuring ModSecurity to allow legitimate API requests (JSON bodies, file uploads) while blocking malicious payloads; designing a generation algorithm that never produces impossible situations across all speed and height variations.

---

## Architecture

```
                          Internet
                             │
                             ▼
                     ┌───────────────┐
                     │  WAF / Apache │
                     │  ModSecurity  │
                     │ 10.5.0.2:443  │◄── Port 1443 (host)
                     └───────┬───────┘
                             │ HTTPS
                             ▼
                     ┌───────────────┐
                     │  Nginx Proxy  │
                     │   10.5.0.3    │
                     └───┬───────┬───┘
                         │       │
                    /    │       │  /api
                         ▼       ▼
               ┌─────────────┐  ┌──────────────┐
               │ React (SPA) │  │   FastAPI     │
               │  10.5.0.4   │  │  10.5.0.5    │
               │   Nginx     │  │   Uvicorn    │
               └─────────────┘  └──────┬───────┘
                                       │
                           ┌───────────┼───────────┐
                           │           │           │
                           ▼           ▼           ▼
                    ┌───────────┐ ┌─────────┐ ┌───────────┐
                    │  MariaDB  │ │  Vault  │ │ Avalanche │
                    │ 10.5.0.6  │ │10.5.0.7 │ │ (testnet) │
                    └───────────┘ └─────────┘ └───────────┘
```

All internal communication between services uses HTTPS with certificates signed by the custom CA (caPapata).

---

## License

This project was developed as academic work for **42 Madrid** and is not licensed for commercial distribution.

### Third-party resources

| Resource | Usage |
|----------|-------|
| [React](https://react.dev) | Frontend framework |
| [FastAPI](https://fastapi.tiangolo.com) | Backend framework |
| [MariaDB](https://mariadb.org) | Relational database |
| [HashiCorp Vault](https://www.vaultproject.io) | Secrets management |
| [ModSecurity](https://modsecurity.org) | Web Application Firewall |
| [Groq](https://groq.com) | LLM inference (Llama 3.3 70B) |
| [smolagents](https://github.com/huggingface/smolagents) | AI agent framework |
| [Authlib](https://docs.authlib.org) | OAuth 2.0 library |
| [Web3.py](https://web3py.readthedocs.io) | Ethereum/Avalanche blockchain interaction |
| [Avalanche](https://www.avax.network) | Blockchain network (testnet C-Chain) |
| [Docker](https://www.docker.com) | Service containerization |
| [Nginx](https://nginx.org) | Web server / reverse proxy |
| [Vite](https://vitejs.dev) | Frontend bundler |
| [PyJWT](https://pyjwt.readthedocs.io) | JWT tokens |
| [bcrypt](https://github.com/pyca/bcrypt) | Password hashing |
