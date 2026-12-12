from pydantic import BaseModel, ConfigDict, Field


class MensajeResponse(BaseModel):
    mensaje: str = Field(description="Mensaje de estado del servicio")


class ErrorResponse(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [{"detail": "Producto no encontrado"}],
        },
    )

    detail: str = Field(description="Detalle legible del error")


class ProductoCreate(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
        json_schema_extra={
            "examples": [
                {"nombre": "Teclado", "precio": 25.5, "stock": 8},
            ],
        },
    )

    nombre: str = Field(min_length=1, max_length=120, description="Nombre del producto")
    precio: float = Field(ge=0, allow_inf_nan=False, description="Precio no negativo")
    stock: int = Field(ge=0, description="Unidades disponibles; debe ser un entero no negativo")


class ProductoResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "examples": [
                {"codigo": 1, "nombre": "Teclado", "precio": 25.5, "stock": 8},
            ],
        },
    )

    codigo: int = Field(description="Identificador autogenerado del producto")
    nombre: str = Field(description="Nombre del producto")
    precio: float = Field(description="Precio unitario")
    stock: int = Field(description="Unidades disponibles")
