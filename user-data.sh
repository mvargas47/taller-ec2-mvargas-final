#!/bin/bash
# User data para Amazon Linux 2023: instala Node, escribe la API refactorizada
# y la deja corriendo como servicio en el puerto 80.
dnf install -y nodejs

mkdir -p /opt/api
cat > /opt/api/server.js <<'FIN'
'use strict';

/**
 * API de notas (versión refactorizada).
 *
 * El comportamiento es idéntico al original: mismas rutas, mismos códigos
 * de estado, mismas cabeceras y mismo cuerpo JSON. Solo cambia cómo está
 * organizado el código.
 */
const http = require('http');

// ---------------------------------------------------------------------------
// Configuración (antes: números y textos sueltos dentro del código)
// ---------------------------------------------------------------------------
const PUERTO = process.env.PORT || 80;
const NOMBRE_EQUIPO = 'Equipo NN';
const NOTA_MINIMA = 3.0;
const NOTAS_ESTUDIANTES = [4.5, 3.5, 2.5, 4.0];

const CODIGO_OK = 200;
const CODIGO_NO_ENCONTRADO = 404;
const CABECERAS_JSON = { 'Content-Type': 'application/json' };

// ---------------------------------------------------------------------------
// Datos: de dónde salen las notas. No decide reglas.
// ---------------------------------------------------------------------------
function obtenerNotas() {
  return NOTAS_ESTUDIANTES;
}

// ---------------------------------------------------------------------------
// Lógica: las reglas del negocio. No sabe nada de HTTP y se prueba sola.
// ---------------------------------------------------------------------------
function calcularPromedio(notas) {
  const suma = notas.reduce((acumulado, nota) => acumulado + nota, 0);
  return suma / notas.length;
}

function estaAprobado(promedio) {
  return promedio >= NOTA_MINIMA;
}

function construirResumenNotas(notas) {
  const promedio = calcularPromedio(notas);
  return { promedio, aprobado: estaAprobado(promedio) };
}

// ---------------------------------------------------------------------------
// Presentación: una sola forma de responder (antes: repetida cuatro veces).
// ---------------------------------------------------------------------------
function responder(res, codigo, datos) {
  res.writeHead(codigo, CABECERAS_JSON);
  res.end(JSON.stringify(datos));
}

// ---------------------------------------------------------------------------
// Rutas: cada una hace una sola cosa.
// ---------------------------------------------------------------------------
const RUTAS = {
  '/salud': (res) => responder(res, CODIGO_OK, { estado: 'ok' }),
  '/equipo': (res) => responder(res, CODIGO_OK, { equipo: NOMBRE_EQUIPO }),
  '/notas': (res) =>
    responder(res, CODIGO_OK, construirResumenNotas(obtenerNotas())),
};

function manejarPeticion(req, res) {
  const atenderRuta = RUTAS[req.url];

  if (atenderRuta) {
    atenderRuta(res);
    return;
  }

  responder(res, CODIGO_NO_ENCONTRADO, { error: 'Ruta no encontrada' });
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------
// Se exporta la lógica para poder probarla sin levantar el servidor.
module.exports = { calcularPromedio, estaAprobado, construirResumenNotas };

if (require.main === module) {
  http.createServer(manejarPeticion).listen(PUERTO);
}
FIN

cat > /etc/systemd/system/api.service <<'FIN'
[Unit]
Description=API de notas
After=network.target

[Service]
ExecStart=/usr/bin/node /opt/api/server.js
Restart=always
User=root

[Install]
WantedBy=multi-user.target
FIN

systemctl daemon-reload
systemctl enable --now api
