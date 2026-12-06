from pydantic import BaseModel, ConfigDict, Field


class ProductoCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    nombre: str = Field(min_length=1, max_length=120)
    precio: float = Field(ge=0, allow_inf_nan=False)
    stock: int = Field(ge=0)


class ProductoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    codigo: int
    nombre: str
    precio: float
    stock: int
