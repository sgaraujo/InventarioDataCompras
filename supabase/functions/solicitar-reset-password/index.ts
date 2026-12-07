import {
  CORS,
  respuesta,
  clienteAdminSupabase,
  generarCodigo,
  hashearCodigo,
  buscarUsuarioPorEmail,
  enviarCorreoCodigo,
} from "../_shared/reset-password.ts";

// Siempre el mismo mensaje, exista o no el correo -- si no, cualquiera
// podria usar este formulario para averiguar que correos estan registrados.
const MENSAJE_GENERICO = { ok: true, mensaje: "Si el correo está registrado, te llegó un código de verificación." };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string") return respuesta(MENSAJE_GENERICO);
    const emailNormalizado = email.trim().toLowerCase();

    const clienteAdmin = clienteAdminSupabase();

    // No deja pedir otro codigo antes de 60s para el mismo correo (evita
    // bombardear el correo de otra persona a punta de clics).
    const haceUnMinuto = new Date(Date.now() - 60_000).toISOString();
    const { data: reciente } = await clienteAdmin
      .from("password_reset_codes")
      .select("id")
      .eq("email", emailNormalizado)
      .gte("creado_en", haceUnMinuto)
      .limit(1);
    if (reciente && reciente.length > 0) return respuesta(MENSAJE_GENERICO);

    const usuario = await buscarUsuarioPorEmail(clienteAdmin, emailNormalizado);
    if (!usuario) return respuesta(MENSAJE_GENERICO);

    const codigo = generarCodigo();
    const codigoHash = await hashearCodigo(codigo);
    const expiraEn = new Date(Date.now() + 15 * 60_000).toISOString();

    const { error: errorInsert } = await clienteAdmin.from("password_reset_codes").insert({
      email: emailNormalizado,
      codigo_hash: codigoHash,
      expira_en: expiraEn,
    });
    if (errorInsert) return respuesta(MENSAJE_GENERICO);

    await enviarCorreoCodigo(usuario.email!, codigo);

    return respuesta(MENSAJE_GENERICO);
  } catch {
    // Nunca revelar detalles del error -- siempre el mismo mensaje generico.
    return respuesta(MENSAJE_GENERICO);
  }
});
