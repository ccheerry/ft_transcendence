COMPOSE_DIR=srcs

all: up

up:
	@echo "Building and starting containers..."
	cd $(COMPOSE_DIR) && docker compose up -d --build

attach:
	@echo "Building, starting and attaching to containers..."
	cd $(COMPOSE_DIR) && docker compose up --build

down:
	@echo "Stopping and removing containers..."
	cd $(COMPOSE_DIR) && docker compose down

down_vol:
	@echo "Stopping and removing containers and volumes..."
	cd $(COMPOSE_DIR) && docker compose down -v

re: down up
	@echo "Rebuilt and started containers."

re_vol: down_vol up
	@echo "Rebuilt containers with new volumes."

.PHONY: all up attach down down_vol re re_vol