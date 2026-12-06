import { DataTypes } from "sequelize";
import { sequelize } from "../config/database";

export const Cliente = sequelize.define("Cliente", {
    codigo: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    nombre: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: { notEmpty: true },
    },
    correo: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: true,
        validate: { notEmpty: true, isEmail: true },
    },
}, {
    tableName: "clientes",
    timestamps: false,
});
