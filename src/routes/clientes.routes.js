import { Router } from 'express';
import {
    getClientes,
    getClienteXid,
    postCliente,
    putCliente,
    patchCliente,
    deleteCliente,
    loginCliente
} from '../controladores/clientes.controller.js';
import { validarJWT } from '../middlewares/validar-jwt.js';
import { loginUsuario } from '../controladores/usuarios.controller.js';

const router = Router();

// Ruta pública para obtener el JWT
// - con usuario y contraseña (tabla usuarios): { usr_usuario, usr_clave }
// - con correo y teléfono (tabla clientes):    { correo, telefono }
router.post('/login', (req, res) => {
    if (req.body?.usr_usuario || req.body?.usuario) {
        return loginUsuario(req, res);
    }
    return loginCliente(req, res);
});

// Rutas de consulta (públicas)
router.get('/clientes', getClientes);
router.get('/clientes/:id', getClienteXid);

// Rutas protegidas con JWT
router.post('/clientes', validarJWT, postCliente);
router.put('/clientes/:id', validarJWT, putCliente);
router.patch('/clientes/:id', validarJWT, patchCliente);
router.delete('/clientes/:id', validarJWT, deleteCliente);

export default router;