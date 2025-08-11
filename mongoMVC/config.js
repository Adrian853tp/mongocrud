// ===== package.json =====
{
  "name": "mongodb-mvc-crud",
  "version": "1.0.0",
  "description": "CRUD con MongoDB usando patrón MVC",
  "main": "app.js",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js",
    "test": "jest"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongodb": "^6.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.1",
    "jest": "^29.6.1"
  },
  "keywords": [
    "mongodb",
    "mvc",
    "crud",
    "express",
    "nodejs"
  ]
}

// ===== .env =====
MONGODB_URI=mongodb;//localhost:27017
DB_NAME=mi_tienda_mvc
PORT=3000
NODE_ENV=development

// ===== .gitignore =====
node_modules/
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.DS_Store
*.log
coverage/
dist/
build/

// ===== middleware/validationMiddleware.js =====
const ResponseView = require('../views/ResponseView');

// Middleware para validar campos requeridos
const validarCamposRequeridos = (camposRequeridos) => {
  return (req, res, next) => {
    const errores = [];
    
    camposRequeridos.forEach(campo => {
      if (!req.body[campo]) {
        errores.push(`El campo '${campo}' es requerido`);
      }
    });

    if (errores.length > 0) {
      return res.status(400).json(ResponseView.error(
        'Errores de validación',
        400,
        errores
      ));
    }

    next();
  };
};

// Middleware para validar tipos de datos
const validarTipos = (validaciones) => {
  return (req, res, next) => {
    const errores = [];

    Object.keys(validaciones).forEach(campo => {
      const valor = req.body[campo];
      const tipo = validaciones[campo];

      if (valor !== undefined) {
        switch (tipo) {
          case 'number':
            if (isNaN(valor)) {
              errores.push(`${campo} debe ser un número`);
            }
            break;
          case 'string':
            if (typeof valor !== 'string') {
              errores.push(`${campo} debe ser texto`);
            }
            break;
          case 'boolean':
            if (typeof valor !== 'boolean') {
              errores.push(`${campo} debe ser verdadero o falso`);
            }
            break;
        }
      }
    });

    if (errores.length > 0) {
      return res.status(400).json(ResponseView.error(
        'Errores de validación de tipos',
        400,
        errores
      ));
    }

    next();
  };
};

module.exports = {
  validarCamposRequeridos,
  validarTipos
};

// ===== test/productoController.test.js =====
const ProductoController = require('../controllers/ProductoController');
const ProductoModel = require('../models/ProductoModel');

// Mock del modelo
jest.mock('../models/ProductoModel');

describe('ProductoController', () => {
  let productoController;
  let mockRequest;
  let mockResponse;

  beforeEach(() => {
    productoController = new ProductoController();
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
  });

  describe('crear', () => {
    it('debería crear un producto exitosamente', async () => {
      const nuevoProducto = {
        _id: '507f1f77bcf86cd799439011',
        nombre: 'Laptop Test',
        precio: 1000,
        categoria: 'electrónicos'
      };

      ProductoModel.prototype.crearProducto = jest.fn().mockResolvedValue(nuevoProducto);
      
      mockRequest.body = {
        nombre: 'Laptop Test',
        precio: 1000,
        categoria: 'electrónicos'
      };

      await productoController.crear(mockRequest, mockResponse);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        message: 'Producto creado exitosamente',
        data: nuevoProducto
      });
    });

    it('debería manejar errores de validación', async () => {
      ProductoModel.prototype.crearProducto = jest.fn()
        .mockRejectedValue(new Error('El nombre es requerido'));

      mockRequest.body = {};

      await productoController.crear(mockRequest, mockResponse);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        message: 'El nombre es requerido'
      });
    });
  });
});

// ===== utils/logger.js =====
class Logger {
  static info(mensaje, datos = null) {
    console.log(`[INFO] ${new Date().toISOString()}: ${mensaje}`);
    if (datos) console.log(datos);
  }

  static error(mensaje, error = null) {
    console.error(`[ERROR] ${new Date().toISOString()}: ${mensaje}`);
    if (error) console.error(error);
  }

  static warn(mensaje, datos = null) {
    console.warn(`[WARN] ${new Date().toISOString()}: ${mensaje}`);
    if (datos) console.warn(datos);
  }

  static debug(mensaje, datos = null) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEBUG] ${new Date().toISOString()}: ${mensaje}`);
      if (datos) console.log(datos);
    }
  }
}

module.exports = Logger;

// ===== ejemplo-uso.js =====
const axios = require('axios'); // npm install axios

const BASE_URL = 'http://localhost:3000/api';

async function ejemploUsoAPI() {
  try {
    console.log('🚀 Iniciando ejemplos de uso de la API...\n');

    // 1. Crear producto
    console.log('=== CREAR PRODUCTO ===');
    const nuevoProducto = await axios.post(`${BASE_URL}/productos`, {
      nombre: 'Laptop Gaming RGB',
      precio: 1500,
      categoria: 'electrónicos',
      stock: 10,
      descripcion: 'Laptop para gaming con luces RGB'
    });
    console.log('Producto creado:', nuevoProducto.data);
    
    const productoId = nuevoProducto.data.data._id;

    // 2. Obtener todos los productos
    console.log('\n=== OBTENER TODOS LOS PRODUCTOS ===');
    const productos = await axios.get(`${BASE_URL}/productos?pagina=1&limite=5`);
    console.log('Productos paginados:', productos.data);

    // 3. Obtener producto por ID
    console.log('\n=== OBTENER PRODUCTO POR ID ===');
    const producto = await axios.get(`${BASE_URL}/productos/${productoId}`);
    console.log('Producto encontrado:', producto.data);

    // 4. Actualizar producto
    console.log('\n=== ACTUALIZAR PRODUCTO ===');
    const productoActualizado = await axios.put(`${BASE_URL}/productos/${productoId}`, {
      precio: 1400,
      stock: 8,
      enOferta: true
    });
    console.log('Producto actualizado:', productoActualizado.data);

    // 5. Buscar con filtros
    console.log('\n=== BUSCAR CON FILTROS ===');
    const productosFiltrados = await axios.get(
      `${BASE_URL}/productos?categoria=electrónicos&precio_min=1000`
    );
    console.log('Productos filtrados:', productosFiltrados.data);

    // 6. Productos con stock bajo
    console.log('\n=== PRODUCTOS CON STOCK BAJO ===');
    const stockBajo = await axios.get(`${BASE_URL}/productos/stock-bajo?minimo=10`);
    console.log('Stock bajo:', stockBajo.data);

    // 7. Desactivar producto
    console.log('\n=== DESACTIVAR PRODUCTO ===');
    const desactivado = await axios.patch(`${BASE_URL}/productos/${productoId}/desactivar`);
    console.log('Producto desactivado:', desactivado.data);

    // 8. Eliminar producto
    console.log('\n=== ELIMINAR PRODUCTO ===');
    const eliminado = await axios.delete(`${BASE_URL}/productos/${productoId}`);
    console.log('Producto eliminado:', eliminado.data);

  } catch (error) {
    console.error('Error en ejemplo:', error.response?.data || error.message);
  }
}

// Ejecutar ejemplo si el servidor está corriendo
// ejemploUsoAPI();

// ===== Estructura de carpetas =====
/*
mi-proyecto-mvc/
├── config/
│   └── database.js
├── controllers/
│   └── ProductoController.js
├── middleware/
│   └── validationMiddleware.js
├── models/
│   ├── BaseModel.js
│   └── ProductoModel.js
├── routes/
│   └── productoRoutes.js
├── views/
│   └── ResponseView.js
├── utils/
│   └── logger.js
├── test/
│   └── productoController.test.js
├── .env
├── .gitignore
├── app.js
├── ejemplo-uso.js
└── package.json
*/

module.exports = {
  ejemploUsoAPI
};