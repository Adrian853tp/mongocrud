// ===== config/database.js =====
const { MongoClient } = require('mongodb');

class Database {
  constructor() {
    this.client = null;
    this.db = null;
  }

  async conectar() {
    try {
      this.client = new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017');
      await this.client.connect();
      this.db = this.client.db(process.env.DB_NAME || 'mi_tienda_mvc');
      console.log('✅ Conectado a MongoDB');
      return this.db;
    } catch (error) {
      console.error('❌ Error de conexión a MongoDB:', error);
      throw error;
    }
  }

  async desconectar() {
    if (this.client) {
      await this.client.close();
      console.log('🔌 Desconectado de MongoDB');
    }
  }

  getDB() {
    if (!this.db) {
      throw new Error('Base de datos no conectada');
    }
    return this.db;
  }
}

// Singleton para la conexión
const database = new Database();
module.exports = database;

// ===== models/BaseModel.js =====
const { ObjectId } = require('mongodb');
const database = require('../config/database');

class BaseModel {
  constructor(collectionName) {
    this.collectionName = collectionName;
    this.collection = null;
  }

  // Obtener la colección
  getCollection() {
    if (!this.collection) {
      const db = database.getDB();
      this.collection = db.collection(this.collectionName);
    }
    return this.collection;
  }

  // Validar ObjectId
  isValidObjectId(id) {
    return ObjectId.isValid(id);
  }

  // Crear documento
  async create(data) {
    try {
      const collection = this.getCollection();
      const documento = {
        ...data,
        fechaCreacion: new Date(),
        fechaActualizacion: new Date()
      };
      const resultado = await collection.insertOne(documento);
      return await this.findById(resultado.insertedId);
    } catch (error) {
      throw new Error(`Error al crear documento: ${error.message}`);
    }
  }

  // Crear múltiples documentos
  async createMany(documents) {
    try {
      const collection = this.getCollection();
      const documentos = documents.map(doc => ({
        ...doc,
        fechaCreacion: new Date(),
        fechaActualizacion: new Date()
      }));
      const resultado = await collection.insertMany(documentos);
      return resultado;
    } catch (error) {
      throw new Error(`Error al crear documentos: ${error.message}`);
    }
  }

  // Buscar todos
  async findAll(filtro = {}, opciones = {}) {
    try {
      const collection = this.getCollection();
      const cursor = collection.find(filtro, opciones);
      return await cursor.toArray();
    } catch (error) {
      throw new Error(`Error al buscar documentos: ${error.message}`);
    }
  }

  // Buscar por ID
  async findById(id) {
    try {
      if (!this.isValidObjectId(id)) {
        throw new Error('ID no válido');
      }
      const collection = this.getCollection();
      return await collection.findOne({ _id: new ObjectId(id) });
    } catch (error) {
      throw new Error(`Error al buscar por ID: ${error.message}`);
    }
  }

  // Buscar uno
  async findOne(filtro) {
    try {
      const collection = this.getCollection();
      return await collection.findOne(filtro);
    } catch (error) {
      throw new Error(`Error al buscar documento: ${error.message}`);
    }
  }

  // Actualizar por ID
  async updateById(id, actualizacion) {
    try {
      if (!this.isValidObjectId(id)) {
        throw new Error('ID no válido');
      }
      const collection = this.getCollection();
      const datos = {
        ...actualizacion,
        fechaActualizacion: new Date()
      };
      const resultado = await collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: datos }
      );
      return resultado.modifiedCount > 0 ? await this.findById(id) : null;
    } catch (error) {
      throw new Error(`Error al actualizar: ${error.message}`);
    }
  }

  // Actualizar múltiples
  async updateMany(filtro, actualizacion) {
    try {
      const collection = this.getCollection();
      const datos = {
        ...actualizacion,
        fechaActualizacion: new Date()
      };
      return await collection.updateMany(filtro, { $set: datos });
    } catch (error) {
      throw new Error(`Error al actualizar múltiples: ${error.message}`);
    }
  }

  // Eliminar por ID
  async deleteById(id) {
    try {
      if (!this.isValidObjectId(id)) {
        throw new Error('ID no válido');
      }
      const collection = this.getCollection();
      const resultado = await collection.deleteOne({ _id: new ObjectId(id) });
      return resultado.deletedCount > 0;
    } catch (error) {
      throw new Error(`Error al eliminar: ${error.message}`);
    }
  }

  // Eliminar múltiples
  async deleteMany(filtro) {
    try {
      const collection = this.getCollection();
      return await collection.deleteMany(filtro);
    } catch (error) {
      throw new Error(`Error al eliminar múltiples: ${error.message}`);
    }
  }

  // Contar documentos
  async count(filtro = {}) {
    try {
      const collection = this.getCollection();
      return await collection.countDocuments(filtro);
    } catch (error) {
      throw new Error(`Error al contar: ${error.message}`);
    }
  }

  // Paginación
  async paginate(filtro = {}, pagina = 1, limite = 10, ordenar = {}) {
    try {
      const collection = this.getCollection();
      const saltar = (pagina - 1) * limite;
      
      const documentos = await collection
        .find(filtro)
        .sort(ordenar)
        .skip(saltar)
        .limit(limite)
        .toArray();
      
      const total = await this.count(filtro);
      
      return {
        documentos,
        paginaActual: pagina,
        totalPaginas: Math.ceil(total / limite),
        totalDocumentos: total,
        limite
      };
    } catch (error) {
      throw new Error(`Error en paginación: ${error.message}`);
    }
  }
}

module.exports = BaseModel;

// ===== models/ProductoModel.js =====
const BaseModel = require('./BaseModel');

class ProductoModel extends BaseModel {
  constructor() {
    super('productos');
  }

  // Validaciones específicas para productos
  validarProducto(data) {
    const errores = [];

    if (!data.nombre || data.nombre.trim() === '') {
      errores.push('El nombre es requerido');
    }

    if (!data.precio || data.precio <= 0) {
      errores.push('El precio debe ser mayor a 0');
    }

    if (!data.categoria || data.categoria.trim() === '') {
      errores.push('La categoría es requerida');
    }

    if (data.stock < 0) {
      errores.push('El stock no puede ser negativo');
    }

    return errores;
  }

  // Crear producto con validación
  async crearProducto(data) {
    const errores = this.validarProducto(data);
    if (errores.length > 0) {
      throw new Error(`Errores de validación: ${errores.join(', ')}`);
    }

    return await this.create({
      nombre: data.nombre.trim(),
      precio: parseFloat(data.precio),
      categoria: data.categoria.trim(),
      stock: parseInt(data.stock) || 0,
      descripcion: data.descripcion || '',
      activo: data.activo !== undefined ? data.activo : true
    });
  }

  // Buscar productos por categoría
  async buscarPorCategoria(categoria) {
    return await this.findAll({ categoria: categoria });
  }

  // Buscar productos con stock bajo
  async buscarStockBajo(minimo = 5) {
    return await this.findAll({ 
      stock: { $lte: minimo },
      activo: true 
    });
  }

  // Buscar productos en rango de precio
  async buscarPorRangoPrecio(precioMin, precioMax) {
    return await this.findAll({
      precio: { $gte: precioMin, $lte: precioMax },
      activo: true
    });
  }

  // Actualizar stock
  async actualizarStock(id, nuevoStock) {
    if (nuevoStock < 0) {
      throw new Error('El stock no puede ser negativo');
    }
    return await this.updateById(id, { stock: nuevoStock });
  }

  // Desactivar producto (soft delete)
  async desactivarProducto(id) {
    return await this.updateById(id, { activo: false });
  }
}

module.exports = ProductoModel;

// ===== controllers/ProductoController.js =====
const ProductoModel = require('../models/ProductoModel');

class ProductoController {
  constructor() {
    this.productoModel = new ProductoModel();
  }

  // Crear producto
  async crear(req, res) {
    try {
      const producto = await this.productoModel.crearProducto(req.body);
      res.status(201).json({
        success: true,
        message: 'Producto creado exitosamente',
        data: producto
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Obtener todos los productos
  async obtenerTodos(req, res) {
    try {
      const { categoria, precio_min, precio_max, pagina = 1, limite = 10 } = req.query;
      let filtro = { activo: true };

      // Aplicar filtros
      if (categoria) {
        filtro.categoria = categoria;
      }

      if (precio_min || precio_max) {
        filtro.precio = {};
        if (precio_min) filtro.precio.$gte = parseFloat(precio_min);
        if (precio_max) filtro.precio.$lte = parseFloat(precio_max);
      }

      const resultado = await this.productoModel.paginate(
        filtro, 
        parseInt(pagina), 
        parseInt(limite),
        { fechaCreacion: -1 }
      );

      res.json({
        success: true,
        data: resultado
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Obtener producto por ID
  async obtenerPorId(req, res) {
    try {
      const producto = await this.productoModel.findById(req.params.id);
      if (!producto) {
        return res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
      }

      res.json({
        success: true,
        data: producto
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Actualizar producto
  async actualizar(req, res) {
    try {
      const producto = await this.productoModel.updateById(req.params.id, req.body);
      if (!producto) {
        return res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Producto actualizado exitosamente',
        data: producto
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Eliminar producto
  async eliminar(req, res) {
    try {
      const eliminado = await this.productoModel.deleteById(req.params.id);
      if (!eliminado) {
        return res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Producto eliminado exitosamente'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Desactivar producto
  async desactivar(req, res) {
    try {
      const producto = await this.productoModel.desactivarProducto(req.params.id);
      if (!producto) {
        return res.status(404).json({
          success: false,
          message: 'Producto no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Producto desactivado exitosamente',
        data: producto
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Obtener productos con stock bajo
  async stockBajo(req, res) {
    try {
      const minimo = parseInt(req.query.minimo) || 5;
      const productos = await this.productoModel.buscarStockBajo(minimo);
      
      res.json({
        success: true,
        data: productos,
        message: `Productos con stock menor o igual a ${minimo}`
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = ProductoController;

// ===== routes/productoRoutes.js =====
const express = require('express');
const ProductoController = require('../controllers/ProductoController');

const router = express.Router();
const productoController = new ProductoController();

// Rutas para productos
router.post('/', (req, res) => productoController.crear(req, res));
router.get('/', (req, res) => productoController.obtenerTodos(req, res));
router.get('/stock-bajo', (req, res) => productoController.stockBajo(req, res));
router.get('/:id', (req, res) => productoController.obtenerPorId(req, res));
router.put('/:id', (req, res) => productoController.actualizar(req, res));
router.delete('/:id', (req, res) => productoController.eliminar(req, res));
router.patch('/:id/desactivar', (req, res) => productoController.desactivar(req, res));

module.exports = router;

// ===== views/ResponseView.js =====
class ResponseView {
  static success(data, message = 'Operación exitosa', statusCode = 200) {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    };
  }

  static error(message, statusCode = 500, errors = null) {
    return {
      success: false,
      message,
      errors,
      timestamp: new Date().toISOString()
    };
  }

  static paginated(data, pagination, message = 'Datos obtenidos exitosamente') {
    return {
      success: true,
      message,
      data: data.documentos,
      pagination: {
        currentPage: data.paginaActual,
        totalPages: data.totalPaginas,
        totalItems: data.totalDocumentos,
        itemsPerPage: data.limite
      },
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = ResponseView;

// ===== app.js - Aplicación principal =====
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const database = require('./config/database');
const productoRoutes = require('./routes/productoRoutes');
const ResponseView = require('./views/ResponseView');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware de logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Rutas
app.use('/api/productos', productoRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
  res.json(ResponseView.success(
    { mensaje: 'API funcionando correctamente' },
    'Bienvenido a la API de Productos'
  ));
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json(ResponseView.error('Error interno del servidor'));
});

// Middleware para rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json(ResponseView.error('Ruta no encontrada', 404));
});

// Iniciar servidor
async function iniciarServidor() {
  try {
    await database.conectar();
    
    app.listen(PORT, () => {
      console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
      console.log(`📖 Documentación: http://localhost:${PORT}`);
    });

    // Manejar cierre graceful
    process.on('SIGINT', async () => {
      console.log('\n🛑 Cerrando servidor...');
      await database.desconectar();
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Error al iniciar servidor:', error);
    process.exit(1);
  }
}

iniciarServidor();

module.exports = app;