import express from 'express';
import cors from 'cors';
import clientesRoutes from './routes/clientes.routes.js';
import productosRoutes from './routes/productos.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import { CARPETA_UPLOADS } from './utilidades.js';

const app = express();

// Permisos CORS
// localhost:8100/8101 = ionic serve | https://localhost y capacitor://localhost = APK en el celular
const allowedOrigins = ['http://localhost:8100', 'http://localhost:8101', 'https://localhost', 'capacitor://localhost', 'http://localhost'];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
};

app.use(cors(corsOptions));
// límite más grande porque la foto del producto llega dentro del JSON
app.use(express.json({ limit: '10mb' }));

// Fotos de los productos: https://.../uploads/archivo.jpg
app.use('/uploads', express.static(CARPETA_UPLOADS));

// Rutas
app.use('/api', clientesRoutes);
app.use('/api', productosRoutes);
app.use('/api', pedidosRoutes);

// Ruta 404 para endpoints no encontrados
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    msg: 'Ruta no encontrada',
  });
});

export default app;