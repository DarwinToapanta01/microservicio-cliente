from fastapi import FastAPI

from config.database import engine, Base
from router.producto_router import router as producto_router
from schemas.producto import MensajeResponse

app = FastAPI(
    title="Servicio Producto",
    description="API REST para consultar y administrar el catálogo de productos.",
    version="1.0.0",
    openapi_tags=[
        {"name": "productos", "description": "Operaciones del catálogo de productos."},
    ],
    redirect_slashes=False
)

Base.metadata.create_all(bind=engine)

app.include_router(producto_router, prefix="/api")

@app.get(
    "/",
    summary="Comprobar estado del servicio",
    description="Confirma que el microservicio Producto está disponible.",
    response_model=MensajeResponse,
    response_description="Estado del microservicio",
)
def inicio():
    return {"mensaje": "Servicio producto ejecutando con éxito"}
