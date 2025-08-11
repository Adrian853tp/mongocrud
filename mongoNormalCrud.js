const { MongoClient, ObjectId } = require('mongodb');

// Configuración de conexión
const uri = 'mongodb://localhost:27017';
const dbName = 'mi_tienda';
const collectionName = 'productos';

class MongoDBCRUD {
  constructor() {
    this.client = new MongoClient(uri);
    this.db = null;
    this.collection = null;
  }

  // Conectar a la base de datos
  async conectar() {
    try {
      await this.client.connect();
      this.db = this.client.db(dbName);
      this.collection = this.db.collection(collectionName);
      console.log('✅ Conectado a MongoDB');
    } catch (error) {
      console.error('❌ Error de conexión:', error);
      throw error;
    }
  }

  // Desconectar
  async desconectar() {
    await this.client.close();
    console.log('🔌 Desconectado de MongoDB');
  }

  // CREATE - Crear un documento
  async crear(documento) {
    try {
      const resultado = await this.collection.insertOne(documento);
      console.log('✅ Documento creado con ID:', resultado.insertedId);
      return resultado;
    } catch (error) {
      console.error('❌ Error al crear:', error);
      throw error;
    }
  }

  // CREATE - Crear múltiples documentos
  async crearVarios(documentos) {
    try {
      const resultado = await this.collection.insertMany(documentos);
      console.log('✅ Documentos creados:', resultado.insertedCount);
      return resultado;
    } catch (error) {
      console.error('❌ Error al crear varios:', error);
      throw error;
    }
  }

  // READ - Leer todos los documentos
  async leerTodos() {
    try {
      const documentos = await this.collection.find({}).toArray();
      console.log('📖 Documentos encontrados:', documentos.length);
      return documentos;
    } catch (error) {
      console.error('❌ Error al leer todos:', error);
      throw error;
    }
  }

  // READ - Leer un documento por ID
  async leerPorId(id) {
    try {
      const documento = await this.collection.findOne({ _id: new ObjectId(id) });
      if (documento) {
        console.log('📖 Documento encontrado:', documento.nombre || documento._id);
      } else {
        console.log('🔍 No se encontró documento con ID:', id);
      }
      return documento;
    } catch (error) {
      console.error('❌ Error al leer por ID:', error);
      throw error;
    }
  }

  // READ - Buscar documentos con filtros
  async buscar(filtro, opciones = {}) {
    try {
      const cursor = this.collection.find(filtro, opciones);
      const documentos = await cursor.toArray();
      console.log('🔍 Documentos encontrados con filtro:', documentos.length);
      return documentos;
    } catch (error) {
      console.error('❌ Error al buscar:', error);
      throw error;
    }
  }

  // UPDATE - Actualizar un documento
  async actualizar(id, actualizacion) {
    try {
      const resultado = await this.collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: actualizacion }
      );
      console.log('✅ Documentos modificados:', resultado.modifiedCount);
      return resultado;
    } catch (error) {
      console.error('❌ Error al actualizar:', error);
      throw error;
    }
  }

  // UPDATE - Actualizar múltiples documentos
  async actualizarVarios(filtro, actualizacion) {
    try {
      const resultado = await this.collection.updateMany(
        filtro,
        { $set: actualizacion }
      );
      console.log('✅ Documentos modificados:', resultado.modifiedCount);
      return resultado;
    } catch (error) {
      console.error('❌ Error al actualizar varios:', error);
      throw error;
    }
  }

  // DELETE - Eliminar un documento
  async eliminar(id) {
    try {
      const resultado = await this.collection.deleteOne({ _id: new ObjectId(id) });
      console.log('🗑️ Documentos eliminados:', resultado.deletedCount);
      return resultado;
    } catch (error) {
      console.error('❌ Error al eliminar:', error);
      throw error;
    }
  }

  // DELETE - Eliminar múltiples documentos
  async eliminarVarios(filtro) {
    try {
      const resultado = await this.collection.deleteMany(filtro);
      console.log('🗑️ Documentos eliminados:', resultado.deletedCount);
      return resultado;
    } catch (error) {
      console.error('❌ Error al eliminar varios:', error);
      throw error;
    }
  }

  // Operaciones adicionales útiles

  // Contar documentos
  async contar(filtro = {}) {
    try {
      const total = await this.collection.countDocuments(filtro);
      console.log('📊 Total de documentos:', total);
      return total;
    } catch (error) {
      console.error('❌ Error al contar:', error);
      throw error;
    }
  }

  // Paginación
  async paginar(filtro = {}, pagina = 1, limite = 10) {
    try {
      const saltar = (pagina - 1) * limite;
      const documentos = await this.collection
        .find(filtro)
        .skip(saltar)
        .limit(limite)
        .toArray();
      
      const total = await this.contar(filtro);
      
      return {
        documentos,
        paginaActual: pagina,
        totalPaginas: Math.ceil(total / limite),
        totalDocumentos: total
      };
    } catch (error) {
      console.error('❌ Error en paginación:', error);
      throw error;
    }
  }
}


// Función para uso directo sin clase
async function crudDirecto() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection('usuarios');

    // CREATE
    const usuario = { nombre: 'Juan', email: 'juan@email.com', edad: 25 };
    const resultado = await collection.insertOne(usuario);
    console.log('Usuario creado:', resultado.insertedId);

    // READ
    const usuarios = await collection.find({ edad: { $gte: 18 } }).toArray();
    console.log('Usuarios adultos:', usuarios);

    // UPDATE
    await collection.updateOne(
      { _id: resultado.insertedId },
      { $set: { edad: 26 } }
    );

    // DELETE
    await collection.deleteOne({ _id: resultado.insertedId });

  } finally {
    await client.close();
  }
}

// Ejecutar ejemplo
// ejemploUso();

module.exports = MongoDBCRUD;