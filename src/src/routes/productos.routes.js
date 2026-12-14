import { Router } from 'express';
import { 
    getProductos, 
    getProductoXid, 
    postProducto, 
    putProducto, 
    patchProducto, 
    deleteProducto 
} from '../controladores/productos.controller.js';

const router = Router();

router.get('/productos', getProductos);
router.get('/productos/:id', getProductoXid);
router.post('/productos', postProducto);
router.put('/productos/:id', putProducto);
router.patch('/productos/:id', patchProducto);
router.delete('/productos/:id', deleteProducto);

export default router;