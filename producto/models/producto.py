from sqlalchemy import CheckConstraint, Column, Float, Integer, String
from config.database import Base


class Producto(Base):
    __tablename__ = "Producto"
    __table_args__ = (
        CheckConstraint("precio >= 0", name="ck_producto_precio_no_negativo"),
        CheckConstraint("stock >= 0", name="ck_producto_stock_no_negativo"),
    )

    codigo = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(120), nullable=False)
    precio = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False)
