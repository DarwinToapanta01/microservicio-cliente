# Sistema de gestion de clientes, productos y facturas

Aplicacion academica ESPE con microservicios y almacenamiento separado por servicio. El navegador usa el frontend; Nginx reenvia `/api` y `/auth` al API Gateway. Las APIs de los microservicios no publican puertos al host.

## Tecnologias y carpetas

- `frontend/`: React + Vite, servida por Nginx.
- `api-gateway/`: Java 21, Spring Boot y Spring Cloud Gateway; autenticacion JWT, autorizacion RBAC, CORS, headers y rate limit.
- `cliente/`: Bun, Fastify, Sequelize y PostgreSQL.
- `producto/`: Python, FastAPI, SQLAlchemy y SQLite.
- `factura/`: NestJS, Prisma ORM for MongoDB y MongoDB.
- `docker-compose.yml`: red privada, bases de datos persistentes y servicios de aplicacion.
- `CONTRATOS_API.md`: rutas, cuerpos, respuestas y permisos.
- `INFORME_VERIFICACION_FASE9.md`: matriz, resultados observados y evidencias pendientes de la Fase 9.
- `arquitectura.drawio` y `arquitectura.svg`: diagrama editable y exportacion vectorial.

## Requisitos

Docker Desktop o Docker Engine con Compose v2. Para desarrollo local tambien se requieren Bun, Python 3.12, Node.js/npm y Java 21. El Gateway utiliza el Maven Wrapper del repositorio.

## Configuracion segura

1. Copia `.env.example` a `.env` en la raiz.
2. Sustituye todos los valores `REPLACE_WITH...`; no compartas ni subas `.env`.
3. Genera contrasenas diferentes de al menos 12 caracteres y un `JWT_SECRET` aleatorio de al menos 32 bytes. Por ejemplo, `openssl rand -hex 32` sirve para generar una clave hexadecimal.
4. MantÃ©n `AUTH_ADMIN_USER` y `AUTH_USER_USER` distintos. El Gateway rechaza contrasenas de ejemplo o de menos de 12 caracteres.
5. Usa caracteres hexadecimales/alfa-numericos para las contrasenas Mongo incluidas en `DATABASE_URL`; si usas otros caracteres, codificalos para URL.

Compose exige estas variables y no contiene contrasenas incorporadas. En despliegues reales usa secretos gestionados por la plataforma y TLS en un proxy de entrada.

**Datos preexistentes:** los volumenes PostgreSQL/MongoDB persisten. Cambiar una contrasena en `.env` no cambia la contrasena de una base ya inicializada. Conserva el valor compatible con el volumen o planifica una actualizacion de credenciales. Nunca uses `docker compose down -v` para resolver un error de conexion. El modelo nuevo de Cliente crea la tabla `clientes`; los registros antiguos de la tabla previa requieren una migracion de datos definida por separado porque no contienen un correo equivalente.

## Ejecutar con Docker

Desde la raiz, luego de configurar `.env`:

```powershell
docker compose up -d --build
docker compose ps
```

- Frontend: `http://localhost:8080`
- API Gateway: `http://localhost:3000`
- PostgreSQL, MongoDB y microservicios: solo red interna `microservices-network`.
- SQLite persiste en `producto/data/producto.db`.

Para detener servicios sin borrar datos: `docker compose down`. Para ver logs: `docker compose logs -f api-gateway` o el nombre del servicio correspondiente.

## Login y roles

`POST /auth/login` recibe `{ "username": "...", "password": "..." }` y responde un JWT Bearer con expiracion. El frontend lo guarda durante la sesion y lo envia en `Authorization: Bearer <token>`.

- `ADMINISTRADOR`: CRUD de clientes, productos y facturas.
- `USUARIO`: lectura de clientes/productos/facturas y creacion de facturas/detalles. Las escrituras de catalogo se bloquean en el Gateway.
- Token ausente, firma incorrecta o token vencido: `401`.
- Rol sin permiso para la operacion: `403`.
- Login: hasta 10 solicitudes/minuto por IP. APIs: hasta 120 solicitudes/minuto por IP (por instancia).

Los permisos se verifican en el Gateway, no solo en la interfaz. CORS permite los origenes configurados en `CORS_ALLOWED_ORIGINS`; la configuracion local predeterminada coincide con el frontend. La interfaz usa Nginx para que las llamadas del navegador sean del mismo origen.

### Ejemplo PowerShell

```powershell
$loginBody = @{ username = $env:AUTH_ADMIN_USER; password = $env:AUTH_ADMIN_PASSWORD } | ConvertTo-Json
$session = Invoke-RestMethod -Uri http://localhost:3000/auth/login -Method Post -ContentType 'application/json' -Body $loginBody
$headers = @{ Authorization = "Bearer $($session.access_token)" }
Invoke-RestMethod -Uri http://localhost:3000/api/clientes -Headers $headers
```

## Endpoints

Las rutas completas y ejemplos de cuerpos estan en [CONTRATOS_API.md](CONTRATOS_API.md). Bases publicas:

- `/api/clientes`
- `/api/productos`
- `/api/facturas`

El frontend solo llama al Gateway. Factura consulta internamente Cliente y Producto mediante nombres DNS de Compose. Los detalles usan precio vigente del producto al crear/modificar la linea. En factura, `total` suma subtotales y `total_a_pagar = total - descuento + iva`; descuento e IVA son importes, no porcentajes.

## Pruebas y revision de dependencias

```powershell
# Cliente
cd cliente; bun run typecheck; bun run test
# Producto
cd ..\producto; python -m unittest discover -s tests -v
# Factura
cd ..\factura; npm test; npm run test:e2e
# Frontend
cd ..\frontend; npm ci; npm run build
# Dependencias Java (se necesita JDK 21)
cd ..\api-gateway; .\mvnw.cmd test
```

Revision de dependencias: ejecutar `npm audit` dentro de `cliente`, `factura` y `frontend`; para Python usar `pip-audit -r producto/requirements.txt`. El entorno de desarrollo puede requerir acceso al registro de paquetes. Verificacion realizada: `npm audit` reporta cero vulnerabilidades en `cliente`, `factura` y `frontend`. `pip-audit` no se ejecuto en este entorno.

## Seguridad y alcance

Implementado: JWT HS256 con expiracion, roles en Gateway, validacion de entradas en APIs, secretos por variables de entorno, rate limit en Nginx por IP cliente y en Gateway por IP de conexion, CORS limitado y headers de seguridad. El rate limit en memoria no se comparte entre replicas; el Gateway tambien ve una sola IP de Nginx para solicitudes proxificadas. La revision actual de `npm audit` reporta cero vulnerabilidades en los tres proyectos JavaScript auditados. HTTPS/TLS no se configura para la demostracion local; agrega TLS antes de exponer el sistema fuera de localhost.
