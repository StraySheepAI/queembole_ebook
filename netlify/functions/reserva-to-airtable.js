// Netlify Function: recibe la notificación de "New form submission" de Netlify Forms
// (formulario "reserva-fisica" en registro.html) y crea un registro en Airtable.
//
// Configuración necesaria en Netlify (Site settings → Environment variables):
//   AIRTABLE_TOKEN      -> Personal Access Token de Airtable (scope: data.records:write)
// Opcionales (si no se setean, usa los valores de esta base/tabla ya creada):
//   AIRTABLE_BASE_ID    -> appG7EJ1TMOzu3R4D
//   AIRTABLE_TABLE      -> Reservas Qué Embole
//
// Configuración necesaria en Netlify (Site settings → Forms → Form notifications):
//   Agregar notificación "Outgoing webhook" para el formulario "reserva-fisica"
//   apuntando a: https://TU-SITIO.netlify.app/.netlify/functions/reserva-to-airtable

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN;
  const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID || 'appG7EJ1TMOzu3R4D';
  const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || 'Reservas Qué Embole';

  if (!AIRTABLE_TOKEN) {
    console.error('Falta AIRTABLE_TOKEN en las variables de entorno de Netlify.');
    return { statusCode: 500, body: 'Missing Airtable token' };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  // Netlify manda el submission dentro de "payload", con los campos del form en "data"
  const payload = body.payload || body;
  const data = payload.data || payload;

  const nombre = data.name || data.Nombre || '';
  const email = data.email || data.Email || '';

  if (!nombre && !email) {
    return { statusCode: 400, body: 'Faltan datos del formulario' };
  }

  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          Nombre: nombre,
          Email: email,
          Fecha: new Date().toISOString(),
          Estado: 'Nueva',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Airtable error:', errText);
      return { statusCode: 502, body: 'Error al guardar en Airtable' };
    }

    return { statusCode: 200, body: 'OK' };
  } catch (err) {
    console.error('Error de red hacia Airtable:', err);
    return { statusCode: 500, body: 'Error interno' };
  }
};
