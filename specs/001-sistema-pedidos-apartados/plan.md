# Implementation Plan: Sistema de pedidos y apartados

**Branch**: `001-sistema-pedidos-apartados` | **Date**: 2026-11-26 | **Spec**: [spec.md](./spec.md)

## Summary

Implementar y documentar el MVP de “El buen tenis”: catálogo consultable con filtros, autenticación de clientes, carrito, compra total, apartado con anticipo del 50 %, consulta propia de apartados y operaciones básicas de administración e inventario. El backend concentra las reglas de negocio en Express/TypeScript y MySQL, usa transacciones con `SELECT ... FOR UPDATE`, pagos simulados y una única función `cobrar()` para crear operaciones.

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js 22 LTS

**Primary Dependencies**: Express 5, React 19, Vite 6, mysql2, bcryptjs, helmet, express-rate-limit

**Storage**: MySQL 8.0.16+ relacional

**Testing**: typecheck/build y pruebas manuales o de integración en MySQL

**Target Platform**: Navegador web y servidor Node.js local

**Project Type**: Aplicación web con `client/` y `server/`

**Performance Goals**: Respuesta interactiva en catálogo y checkout; ausencia de sobreventa bajo concurrencia

**Constraints**: Pagos simulados; sin pasarela real, cancelaciones/reembolsos automáticos ni integración externa de caja

**Scale/Scope**: MVP de una tienda con usuarios y roles internos

## Constitution Check

| Gate | Estado | Evidencia |
|---|---|---|
| Alcance limitado al MVP | Pasa | Historias P1/P2 y exclusiones explícitas |
| Stack obligatorio | Pasa | React/TypeScript/Vite, Express/TypeScript, MySQL |
| Separación de responsabilidades | Pasa | Presentación, rutas, servicios y SQL separados |
| Autorización por rol | Pasa | Middleware y sesión de servidor; ningún control de UI sustituye autorización |
| Stock con transacción y bloqueo | Pasa | `cobrar()` usa transacción y `FOR UPDATE` |
| Cobro único y simulado | Pasa | Función única `cobrar()` y pago `SIMULADO` |
| Enums coherentes | Pasa | Tipos TS reflejan los enums de MySQL |
| Seguridad | Pasa | Helmet, rate limit, HttpOnly/SameSite, bcrypt y parámetros SQL |
| Interfaz documentada | Pasa | [DESIGN.md](../../DESIGN.md) |

Post-design: no se identificaron excepciones a la constitución.

## Project Structure

### Documentation

```text
specs/001-sistema-pedidos-apartados/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/openapi.yaml
└── tasks.md
```

### Source Code

```text
client/
├── src/
│   ├── App.tsx
│   ├── api.ts
│   ├── main.tsx
│   └── styles.css
└── public/

server/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/database.ts
│   ├── services/auth.ts
│   ├── services/cobrar.ts
│   └── types/database.ts
└── database/
    └── schema.sql
```

**Structure Decision**: Aplicación web separada en `client/` y `server/`, con lógica HTTP en `app.ts`, autenticación en `services/auth.ts`, reglas transaccionales en `services/cobrar.ts` y persistencia con consultas parametrizadas.
