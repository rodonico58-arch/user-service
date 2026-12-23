const express = require("express");
const path = require("path");
const app = express();
const port = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Datos de usuarios en memoria
const users = [
  { id: 1, name: "taller", email: "alice@example.com" },
  { id: 2, name: "Bob", email: "bob@example.com" },
  { id: 3, name: "Carlos", email: "carlos@example.com" },
];
const bookings = [];

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function renderTurnos({
  date = "",
  comments = "",
  message = "",
  isError = false,
} = {}) {
  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  return `
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Reservar un turno</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; font-family: system-ui, sans-serif; color: #eef5ff; background: radial-gradient(ellipse at top, #17304a, #0b1220 65%); }
          main { width: min(100%, 560px); padding: 36px; border: 1px solid #ffffff20; border-radius: 20px; background: #111d2ddd; box-shadow: 0 24px 80px #0006; }
          .eyebrow { margin: 0 0 8px; color: #67e8f9; font-size: .8rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
          h1 { margin: 0 0 10px; font-size: clamp(2rem, 6vw, 2.6rem); }
          .intro { margin: 0 0 28px; color: #b6c4d8; line-height: 1.6; }
          label { display: block; margin: 20px 0 8px; font-weight: 650; }
          input, textarea { width: 100%; padding: 13px 14px; border: 1px solid #40536b; border-radius: 10px; outline: none; background: #0c1726; color: #f8fafc; font: inherit; }
          input:focus, textarea:focus { border-color: #22d3ee; box-shadow: 0 0 0 3px #22d3ee25; }
          textarea { min-height: 120px; resize: vertical; }
          button { width: 100%; margin-top: 24px; padding: 14px; border: 0; border-radius: 10px; background: linear-gradient(110deg, #06b6d4, #2563eb); color: white; font: inherit; font-weight: 750; cursor: pointer; }
          button:hover { filter: brightness(1.1); }
          .message { margin: 0 0 18px; padding: 12px 14px; border-radius: 10px; background: ${isError ? "#7f1d1d" : "#064e3b"}; color: #ecfeff; }
          @media (max-width: 480px) { main { padding: 26px 20px; } }
        </style>
      </head>
      <body>
        <main>
          <p class="eyebrow">Taller · Reservas</p>
          <h1>Reservá tu turno</h1>
          <p class="intro">Elegí la fecha que te quede cómoda y contanos cualquier detalle que debamos tener en cuenta.</p>
          ${message ? `<p class="message" role="status">${escapeHtml(message)}</p>` : ""}
          <form action="/turnos" method="post">
            <label for="date">Fecha del turno</label>
            <input id="date" name="date" type="date" min="${minDate}" value="${escapeHtml(date)}" required />
            <label for="comments">Comentarios para la reserva</label>
            <textarea id="comments" name="comments" maxlength="1000" placeholder="Dejanos un comentario (opcional)">${escapeHtml(comments)}</textarea>
            <button type="submit">Reservar turno</button>
          </form>
        </main>
      </body>
    </html>
  `;
}

// Único endpoint de consulta de usuarios
// - GET /users            => lista todos los usuarios
// - GET /users?id=1       => devuelve el usuario con id=1
app.get("/users", (req, res) => {
  const { id } = req.query;
  if (id) {
    const user = users.find((u) => String(u.id) === String(id));
    if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
    return res.json(user);
  }
  return res.json(users);
});

app.get("/turnos", (req, res) => {
  const message =
    req.query.reservado === "1"
      ? "¡Listo! Tu solicitud de turno quedó registrada."
      : "";
  res.send(renderTurnos({ message }));
});

app.get("/admin", (req, res) => {
  const bookingRows = bookings
    .map((booking) => {
      const [year, month, day] = booking.date.split("-");
      const displayDate = `${day}/${month}/${year}`;
      const createdAt = new Date(booking.createdAt).toLocaleString("es-AR");

      return `
        <tr>
          <td>#${booking.id}</td>
          <td>${escapeHtml(displayDate)}</td>
          <td>${escapeHtml(booking.comments || "Sin comentarios")}</td>
          <td><span class="status">Reservado</span></td>
          <td>${escapeHtml(createdAt)}</td>
        </tr>
      `;
    })
    .join("");

  res.send(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Administración de turnos</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100vh; padding: 40px 20px; font-family: system-ui, sans-serif; color: #eef5ff; background: radial-gradient(ellipse at top, #17304a, #0b1220 65%); }
          main { width: min(100%, 1100px); margin: 0 auto; }
          .topline { display: flex; align-items: end; justify-content: space-between; gap: 20px; margin-bottom: 26px; }
          .eyebrow { margin: 0 0 8px; color: #67e8f9; font-size: .8rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
          h1 { margin: 0; font-size: clamp(2rem, 5vw, 2.7rem); }
          .count { padding: 10px 14px; border: 1px solid #ffffff20; border-radius: 12px; background: #111d2ddd; color: #cbd5e1; white-space: nowrap; }
          .panel { overflow: hidden; border: 1px solid #ffffff20; border-radius: 16px; background: #111d2ddd; box-shadow: 0 24px 80px #0006; }
          .table-wrap { overflow-x: auto; }
          table { width: 100%; border-collapse: collapse; text-align: left; }
          th, td { padding: 16px 18px; border-bottom: 1px solid #ffffff14; vertical-align: top; }
          th { color: #9fb0c5; font-size: .78rem; letter-spacing: .08em; text-transform: uppercase; }
          td { color: #e2e8f0; }
          tbody tr:last-child td { border-bottom: 0; }
          .status { display: inline-block; padding: 5px 9px; border-radius: 999px; background: #064e3b; color: #a7f3d0; font-size: .85rem; }
          .empty { padding: 44px 20px; color: #b6c4d8; text-align: center; }
          .empty strong { display: block; margin-bottom: 8px; color: #eef5ff; font-size: 1.1rem; }
          a { display: inline-block; margin-top: 20px; color: #67e8f9; text-decoration: none; }
          a:hover { text-decoration: underline; }
          @media (max-width: 600px) { .topline { align-items: start; flex-direction: column; } th, td { padding: 13px; } }
        </style>
      </head>
      <body>
        <main>
          <header class="topline">
            <div><p class="eyebrow">Taller · Administración</p><h1>Turnos reservados</h1></div>
            <div class="count">${bookings.length} ${bookings.length === 1 ? "reserva" : "reservas"}</div>
          </header>
          <section class="panel" aria-label="Lista de turnos reservados">
            ${
              bookings.length
                ? `<div class="table-wrap"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Comentarios</th><th>Estado</th><th>Registrado</th></tr></thead><tbody>${bookingRows}</tbody></table></div>`
                : `<div class="empty"><strong>Todavía no hay turnos reservados</strong>Las nuevas reservas aparecerán aquí.</div>`
            }
          </section>
          <a href="/turnos">← Ir a reservar un turno</a>
        </main>
      </body>
    </html>
  `);
});

app.post("/turnos", (req, res) => {
  const date = typeof req.body.date === "string" ? req.body.date : "";
  const comments =
    typeof req.body.comments === "string" ? req.body.comments.trim() : "";
  const dateParts = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!dateParts) {
    return res.status(400).send(
      renderTurnos({
        date,
        comments,
        message: "Seleccioná una fecha válida.",
        isError: true,
      }),
    );
  }

  const [, year, month, day] = dateParts;
  const selectedDate = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day)),
  );
  const validCalendarDate =
    selectedDate.getUTCFullYear() === Number(year) &&
    selectedDate.getUTCMonth() === Number(month) - 1 &&
    selectedDate.getUTCDate() === Number(day);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  if (!validCalendarDate || date < today) {
    return res.status(400).send(
      renderTurnos({
        date,
        comments,
        message: "La fecha debe ser válida y no puede estar en el pasado.",
        isError: true,
      }),
    );
  }
  if (comments.length > 1000) {
    return res.status(400).send(
      renderTurnos({
        date,
        comments,
        message: "El comentario no puede superar los 1000 caracteres.",
        isError: true,
      }),
    );
  }

  bookings.push({
    id: bookings.length + 1,
    date,
    comments,
    createdAt: new Date().toISOString(),
  });
  return res.redirect(303, "/turnos?reservado=1");
});

//app.get("/taller", (req, res) => {
//return res.send("<h1>Taller Nico!</h1><p>Bienvenido al taller de Nico</p>");
//});

app.get("/taller", (req, res) => {
  return res.send(`
    <div style="text-align: center; font-family: sans-serif; background-color: #121212; color: #ffffff; padding: 40px; min-height: 100vh;">
      <h1 style="color: #00e5ff; margin-bottom: 10px;">¡Taller en Construcción! 🛠️</h1>
      <p style="font-size: 1.2rem; color: #b0bec5;">Estamos preparando el taller mecánico del futuro. ¡Muy pronto estaremos listos!</p>
      <div style="margin-top: 30px;">
        <img src="/watermarked_img_15370506642574234183.webp" alt="Taller mecánico del futuro" style="max-width: 800px; width: 100%; border-radius: 12px; box-shadow: 0 0 20px rgba(0,229,255,0.4);" />
      </div>
    </div>
  `);
});

app.get(["/contacto", "/contact"], (req, res) => {
  res.send(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Contacto</title>
      </head>
      <body style="margin: 0; font-family: sans-serif; background: #121212; color: #ffffff;">
        <main style="max-width: 600px; margin: 0 auto; padding: 60px 20px; text-align: center;">
          <h1 style="color: #00e5ff;">Contáctanos</h1>
          <p>¿Tenés alguna consulta? Estamos para ayudarte.</p>
          <p><strong>Email:</strong> contacto@taller.com</p>
          <p><strong>Teléfono:</strong> +54 11 1234-5678</p>
        </main>
      </body>
    </html>
  `);
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
