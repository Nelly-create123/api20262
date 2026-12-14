import { conmysql } from '../bd.js';
import { siguienteId, guardarImagen } from '../utilidades.js';

export const getProductos = async (req, res) => {
    try {
        const [rows] = await conmysql.query('SELECT * FROM productos');
        res.json(rows);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal" });
    }
};

export const getProductoXid = async (req, res) => {
    try {
        const [rows] = await conmysql.query(
            'SELECT * FROM productos WHERE prod_id = ?',
            [req.params.id]
        );
        if (rows.length <= 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal" });
    }
};

export const postProducto = async (req, res) => {
    try {
        const {
            prod_codigo,
            prod_nombre,
            prod_descripcion = null,
            prod_stock = 0,
            prod_stock_minimo = 5,
            prod_precio,
            prod_activo = 1,
            prod_imagen = null
        } = req.body;

        const codigoFinal = prod_codigo || `PROD-${Date.now()}`;
        // la foto llega como data:image/...;base64 y se guarda en /uploads
        const imagenFinal = guardarImagen(prod_imagen);
        // el id no es AUTO_INCREMENT en la base, se calcula el siguiente
        const prod_id = await siguienteId(conmysql, 'productos', 'prod_id');

        await conmysql.query(
            `INSERT INTO productos (
                prod_id,
                prod_codigo,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                prod_imagen
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                prod_id,
                codigoFinal,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                imagenFinal
            ]
        );

        res.status(201).json({
            id: prod_id,
            prod_id,
            prod_codigo: codigoFinal,
            prod_nombre,
            prod_descripcion,
            prod_stock,
            prod_stock_minimo,
            prod_precio,
            prod_activo,
            prod_imagen: imagenFinal
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal", error: error.message });
    }
};

export const putProducto = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            prod_codigo,
            prod_nombre,
            prod_descripcion = null,
            prod_stock,
            prod_stock_minimo = 5,
            prod_precio,
            prod_activo = 1,
            prod_imagen = null
        } = req.body;

        const [result] = await conmysql.query(
            `UPDATE productos SET
                prod_codigo = ?,
                prod_nombre = ?,
                prod_descripcion = ?,
                prod_stock = ?,
                prod_stock_minimo = ?,
                prod_precio = ?,
                prod_activo = ?,
                prod_imagen = IFNULL(?, prod_imagen)
            WHERE prod_id = ?`,
            [
                prod_codigo,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                // foto nueva -> se guarda en /uploads; sin foto -> se queda la que tenía
                guardarImagen(prod_imagen),
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        res.json({ message: 'Producto actualizado correctamente' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal" });
    }
};

export const patchProducto = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            prod_codigo = null,
            prod_nombre = null,
            prod_descripcion = null,
            prod_stock = null,
            prod_stock_minimo = null,
            prod_precio = null,
            prod_activo = null,
            prod_imagen = null
        } = req.body;

        const [result] = await conmysql.query(
            `UPDATE productos SET
                prod_codigo = IFNULL(?, prod_codigo),
                prod_nombre = IFNULL(?, prod_nombre),
                prod_descripcion = IFNULL(?, prod_descripcion),
                prod_stock = IFNULL(?, prod_stock),
                prod_stock_minimo = IFNULL(?, prod_stock_minimo),
                prod_precio = IFNULL(?, prod_precio),
                prod_activo = IFNULL(?, prod_activo),
                prod_imagen = IFNULL(?, prod_imagen)
            WHERE prod_id = ?`,
            [
                prod_codigo,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                prod_imagen,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        res.json({ message: 'Producto actualizado parcialmente' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal" });
    }
};

export const deleteProducto = async (req, res) => {
    try {
        const [result] = await conmysql.query(
            'DELETE FROM productos WHERE prod_id = ?',
            [req.params.id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }
        res.sendStatus(204);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Algo salió mal" });
    }
};