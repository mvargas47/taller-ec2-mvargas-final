'use strict';

/**
 * Demuestra que el refactor no cambió el comportamiento.
 * Levanta la API original (puerto 3001) y la refactorizada (3002), pide las
 * mismas rutas a ambas y compara código de estado, cabecera y cuerpo.
 *
 * Uso: node comparar.js
 */
const { spawn } = require('child_process');
const http = require('http');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const RUTAS = ['/salud', '/equipo', '/notas', '/no-existe'];
const ESPERADO_NOTAS = { promedio: 3.625, aprobado: true };

function pedir(puerto, ruta) {
  return new Promise((resolver, rechazar) => {
    http
      .get({ host: '127.0.0.1', port: puerto, path: ruta }, (res) => {
        let cuerpo = '';
        res.on('data', (trozo) => (cuerpo += trozo));
        res.on('end', () =>
          resolver({
            estado: res.statusCode,
            tipo: res.headers['content-type'],
            cuerpo,
          }),
        );
      })
      .on('error', rechazar);
  });
}

function levantar(archivo, puerto) {
  return spawn('node', [archivo], {
    env: { ...process.env, PORT: String(puerto) },
    stdio: 'ignore',
  });
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const original = levantar(path.join(__dirname, 'original/server.js'), 3001);
  const refactor = levantar(path.join(__dirname, 'refactor/server.js'), 3002);
  await esperar(800);

  const lineas = [];
  let todoIgual = true;

  try {
    for (const ruta of RUTAS) {
      const antes = await pedir(3001, ruta);
      const despues = await pedir(3002, ruta);
      const igual = JSON.stringify(antes) === JSON.stringify(despues);
      todoIgual = todoIgual && igual;

      lineas.push(`GET ${ruta}`);
      lineas.push(`  ANTES   : ${antes.estado} ${antes.tipo} ${antes.cuerpo}`);
      lineas.push(`  DESPUES : ${despues.estado} ${despues.tipo} ${despues.cuerpo}`);
      lineas.push(`  ${igual ? 'IGUAL' : 'DIFERENTE'}`);
      lineas.push('');

      if (ruta === '/notas') {
        assert.deepStrictEqual(JSON.parse(antes.cuerpo), ESPERADO_NOTAS);
        assert.deepStrictEqual(JSON.parse(despues.cuerpo), ESPERADO_NOTAS);
      }
    }
  } finally {
    original.kill();
    refactor.kill();
  }

  // Pruebas de la lógica sola, sin servidor.
  const { calcularPromedio, estaAprobado } = require('./refactor/server.js');
  assert.strictEqual(calcularPromedio([4.5, 3.5, 2.5, 4.0]), 3.625);
  assert.strictEqual(estaAprobado(3.0), true);
  assert.strictEqual(estaAprobado(2.99), false);
  lineas.push('Lógica probada sin servidor: calcularPromedio y estaAprobado OK');

  lineas.push(
    todoIgual
      ? 'RESULTADO: el comportamiento NO cambió (4 de 4 rutas idénticas).'
      : 'RESULTADO: HAY DIFERENCIAS.',
  );

  const salida = lineas.join('\n');
  console.log(salida);
  fs.writeFileSync(path.join(__dirname, 'evidencia/comparacion.txt'), salida + '\n');
  process.exit(todoIgual ? 0 : 1);
}

main();
