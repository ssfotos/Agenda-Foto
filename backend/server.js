
import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8009;

// --- Configuration ---
const projectRoot = path.resolve(__dirname, '..');
const dbPath = path.join(projectRoot, 'data', 'db.json');
const distPath = path.join(projectRoot, 'dist');
const upload = multer({ dest: '/tmp/' }); // Temp storage for restore file

// --- Logging for Debugging ---
console.log("--- Iniciando servidor de SSfotos ---");
console.log(`Directorio actual del script (__dirname): ${__dirname}`);
console.log(`Raíz del proyecto calculada: ${projectRoot}`);
console.log(`Ruta del frontend (dist) configurada: ${distPath}`);
console.log(`Ruta de la base de datos (db.json) configurada: ${dbPath}`);
console.log("------------------------------------");


app.use(cors());
app.use(express.json());

// --- Database Helper Functions ---
const readDb = async () => {
  try {
    const data = await fs.readFile(dbPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading database:", error);
    throw new Error("Could not read database.");
  }
};

const writeDb = async (data) => {
  try {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error("Error writing to database:", error);
    throw new Error("Could not write to database.");
  }
};

// --- Authentication Middleware ---
const authMiddleware = async (req, res, next) => {
  const providedKey = req.headers['x-auth-key'];
  if (!providedKey) {
    return res.status(401).json({ message: 'Clave de acceso no proporcionada.' });
  }
  try {
    const db = await readDb();
    if (db.settings && db.settings.accessKey === providedKey) {
      next();
    } else {
      res.status(403).json({ message: 'Clave de acceso inválida.' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error del servidor al validar la clave.' });
  }
};


// --- API Routes ---

// Login
app.post('/api/login', async (req, res) => {
  const { accessKey } = req.body;
  try {
    const db = await readDb();
    if (db.settings && db.settings.accessKey === accessKey) {
      res.json({ message: 'Login exitoso' });
    } else {
      res.status(401).json({ message: 'Clave incorrecta' });
    }
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: 'Error interno del servidor.' });
  }
});

// GET all data
app.get('/api/data', authMiddleware, async (req, res) => {
  try {
    const data = await readDb();
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST (save) all data
app.post('/api/data', authMiddleware, async (req, res) => {
  try {
    await writeDb(req.body);
    res.status(200).json({ message: 'Datos guardados exitosamente.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Change Access Key
app.post('/api/settings/key', authMiddleware, async (req, res) => {
    const { currentKey, newKey } = req.body;
    if (!currentKey || !newKey) {
        return res.status(400).json({ message: 'Faltan datos.' });
    }
    try {
        const db = await readDb();
        if (db.settings.accessKey !== currentKey) {
            return res.status(403).json({ message: 'La clave actual es incorrecta.' });
        }
        db.settings.accessKey = newKey;
        await writeDb(db);
        res.json({ message: 'Clave actualizada exitosamente.' });
    } catch(error) {
        res.status(500).json({ message: 'Error al cambiar la clave.' });
    }
});

// Backup
app.get('/api/backup', authMiddleware, (req, res) => {
    res.download(dbPath, 'db_backup.json');
});

// Restore
app.post('/api/restore', authMiddleware, upload.single('backupFile'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No se subió ningún archivo.' });
    }
    try {
        const backupData = await fs.readFile(req.file.path, 'utf-8');
        JSON.parse(backupData); // Validate JSON
        await fs.copyFile(req.file.path, dbPath);
        await fs.unlink(req.file.path); // Clean up temp file
        res.json({ message: 'Copia de seguridad restaurada exitosamente.' });
    } catch(error) {
        console.error("Restore error:", error);
        await fs.unlink(req.file.path).catch(() => {}); // Attempt cleanup on error
        res.status(500).json({ message: 'El archivo de copia de seguridad es inválido o está corrupto.' });
    }
});

// Clear Data
app.post('/api/data/clear', authMiddleware, async(req, res) => {
    const { accessKey } = req.body;
     try {
        const db = await readDb();
        if (db.settings.accessKey !== accessKey) {
            return res.status(403).json({ message: 'La clave de acceso es incorrecta.' });
        }
        
        const initialDb = {
            settings: { accessKey: db.settings.accessKey }, // Keep the access key
            clients: [], events: [], eventTypes: db.eventTypes,
            services: [], packs: [], invoices: [], suppliers: [], supplierPayments: []
        };

        await writeDb(initialDb);
        res.json({ message: 'Todos los datos han sido borrados.' });
    } catch(error) {
        res.status(500).json({ message: 'Error al borrar los datos.' });
    }
});


// --- Serve Frontend ---
// This serves the static files from the 'dist' directory
app.use(express.static(distPath));

// This is the catch-all route. It sends index.html for any request that doesn't match an API route or a static file.
// This is crucial for single-page applications like React to handle routing correctly.
app.get(/^(?!\/api).*/, (req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      console.error("Error sending index.html:", err);
      res.status(500).send(err);
    }
  });
});


app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});