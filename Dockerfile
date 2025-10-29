# --- ETAPA 1: Construir el Frontend ---
# Usamos una imagen de Node.js ligera para la compilación
FROM node:18-alpine AS builder

# Establecemos el directorio de trabajo
WORKDIR /app

# Copiamos los archivos de configuración y el código fuente del frontend
COPY package.json vite.config.ts tsconfig.json ./
COPY index.html ./
COPY src ./src

# Instalamos las dependencias y construimos la aplicación
# Esto generará una carpeta 'dist' con los archivos optimizados para producción
RUN npm install
RUN npm run build


# --- ETAPA 2: Crear la Imagen de Producción Final ---
# Usamos la misma imagen base para mantener la consistencia
FROM node:18-alpine

# Establecemos el directorio de trabajo
WORKDIR /app

# Indicamos que es un entorno de producción
ENV NODE_ENV=production

# Copiamos el package.json del backend e instalamos solo las dependencias de producción
COPY backend/package.json ./backend/
RUN npm install --prefix backend --omit=dev

# Copiamos el código del servidor del backend
COPY backend/server.js ./backend/

# Copiamos el frontend compilado desde la etapa 'builder'
COPY --from=builder /app/dist ./dist

# Exponemos el puerto en el que corre el servidor
EXPOSE 8009

# El comando para iniciar el servidor cuando el contenedor se ejecute
# El servidor buscará la carpeta 'data' que será montada por docker-compose
CMD ["node", "backend/server.js"]