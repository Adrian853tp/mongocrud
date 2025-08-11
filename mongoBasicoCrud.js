// Instalación: npm install mongodb

const { MongoClient, ObjectId } = require('mongodb');

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);

async function operacionesCRUD() {
  try {
    // Conectar
    await client.connect();
    const db = client.db('mi_app');
    const usuarios = db.collection('usuarios');

    // 🔹 CREATE - Crear
    const nuevoUsuario = await usuarios.insertOne({
      nombre: 'Ana García',
      email: 'ana@email.com',
      edad: 28,
      activo: true,
      fechaRegistro: new Date()
    });
    console.log('✅ Usuario creado:', nuevoUsuario.insertedId);

    // 🔹 READ - Leer
    // Todos los usuarios
    const todosUsuarios = await usuarios.find({}).toArray();
    
    // Un usuario específico
    const usuario = await usuarios.findOne({ 
      _id: nuevoUsuario.insertedId 
    });
    
    // Con filtros
    const usuariosActivos = await usuarios.find({ 
      activo: true,
      edad: { $gte: 18 }
    }).toArray();

    // 🔹 UPDATE - Actualizar
    // Un documento
    await usuarios.updateOne(
      { _id: nuevoUsuario.insertedId },
      { 
        $set: { edad: 29 },
        $push: { hobbies: 'programación' }
      }
    );

    // Múltiples documentos
    await usuarios.updateMany(
      { activo: true },
      { $set: { verificado: true } }
    );

    // 🔹 DELETE - Eliminar
    // Un documento
    await usuarios.deleteOne({ _id: nuevoUsuario.insertedId });
    
    // Múltiples documentos
    await usuarios.deleteMany({ activo: false });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

operacionesCRUD();
