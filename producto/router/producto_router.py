from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from config.database import obtener_db
from schemas.producto import ErrorResponse, MensajeResponse, ProductoCreate, ProductoResponse
from controllers import producto_controller

router = APIRouter(
    prefix="/productos",
    tags=["productos"]
)

PRODUCTO_NO_ENCONTRADO = {
    "model": ErrorResponse,
    "description": "No existe un producto con el código indicado.",
}


@router.get(
    "",
    response_model=list[ProductoResponse],
    summary="Listar productos",
    description="Devuelve los productos ordenados por su código.",
    response_description="Lista de productos registrados",
)
def listar_productos(db : Session = Depends(obtener_db)):
    return producto_controller.obtener_productos(db)

@router.get(
    "/{codigo}",
    response_model=ProductoResponse,
    summary="Consultar producto",
    description="Busca un producto por su código numérico.",
    response_description="Producto encontrado",
    responses={404: PRODUCTO_NO_ENCONTRADO},
)
def buscar_producto(
    codigo: int = Path(description="Código numérico del producto"),
    db: Session = Depends(obtener_db),
):
    producto = producto_controller.obtener_productos_id(db, codigo)
    if not producto:
        raise HTTPException(404, "Producto no encontrado")
    return producto

@router.post(
    "",
    response_model=ProductoResponse,
    summary="Crear producto",
    description="Registra un producto con nombre, precio y stock válidos.",
    response_description="Producto creado",
)
def registrar_producto(producto: ProductoCreate, db: Session = Depends(obtener_db)):
    return producto_controller.crear_productos(db, producto)

@router.put(
    "/{codigo}",
    response_model=ProductoResponse,
    summary="Actualizar producto",
    description="Reemplaza los datos editables de un producto existente.",
    response_description="Producto actualizado",
    responses={404: PRODUCTO_NO_ENCONTRADO},
)
def actualizar_producto(
    codigo: int = Path(description="Código numérico del producto"),
    producto: ProductoCreate = ...,
    db: Session = Depends(obtener_db),
):
    producto_actualizado = producto_controller.actualizar_productos(db, codigo, producto)
    if not producto_actualizado:
        raise HTTPException(404, detail="Producto no encontrado")
    return producto_actualizado


@router.delete(
    "/{codigo}",
    summary="Eliminar producto",
    description="Elimina el producto indicado por su código.",
    response_model=MensajeResponse,
    response_description="Confirmación de eliminación",
    responses={404: PRODUCTO_NO_ENCONTRADO},
)
def eliminar_producto(
    codigo: int = Path(description="Código numérico del producto"),
    db: Session = Depends(obtener_db),
):
    producto_eliminado = producto_controller.eliminar_productos_id(db, codigo)
    if not producto_eliminado:
        raise HTTPException(404, detail="Producto no encontrado")
    return {"mensaje": "Producto eliminado correctamente"}
