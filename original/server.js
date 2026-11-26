// API ORIGINAL (antes del refactor). Reconstruida de la lámina 5 de la clase.
// Las constantes de arranque (http, d, puerto) no aparecen en la lámina; se
// completaron con los datos del enunciado: [4.5, 3.5, 2.5, 4.0] y el puerto 80.
const http = require('http');

let d = [4.5, 3.5, 2.5, 4.0];

const s = http.createServer((req, res) => {

  if (req.url === '/salud') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ estado: 'ok' }));  return;
  }
  if (req.url === '/equipo') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ equipo: 'Equipo NN' }));  return;
  }
  if (req.url === '/notas') {
    let t = 0;
    for (let i = 0; i < d.length; i++) { t = t + d[i]; }
    let p = t / d.length;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ promedio: p, aprobado: p >= 3.0 }));  return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Ruta no encontrada' }));
});

s.listen(process.env.PORT || 80);
