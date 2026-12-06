from sqlalchemy.orm import Session
from models.producto import Producto
from schemas.producto import ProductoCreate


def obtener_productos(db: Session):
    return db.query(Producto).order_by(Producto.codigo).all()


def obtener_productos_id(db: Session, codigo: int):
    return db.query(Producto).filter(Producto.codigo == codigo).first()


def crear_productos(db: Session, producto: ProductoCreate):
    nuevo_producto = Producto(**producto.model_dump())
    db.add(nuevo_producto)
    db.commit()
    db.refresh(nuevo_producto)
    return nuevo_producto


def actualizar_productos(db: Session, codigo: int, producto: ProductoCreate):
    producto_existente = obtener_productos_id(db, codigo)
    if producto_existente is None:
        return None

    for campo, valor in producto.model_dump().items():
        setattr(producto_existente, campo, valor)
    db.commit()
    db.refresh(producto_existente)
    return producto_existente


def eliminar_productos_id(db: Session, codigo: int):
    producto = obtener_productos_id(db, codigo)
    if producto is None:
        return None
    db.delete(producto)
    db.commit()
    return producto
