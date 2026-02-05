.PHONY: dev build db-push db-seed install generate

install:
	pip install -r requirements.txt

generate:
	prisma generate

dev:
	uvicorn src.main:app --reload

build:
	@echo "Python interprets at runtime. Running type checks..."
	pyright src

db-push:
	prisma db push

db-seed:
	python3 -m src.seed
