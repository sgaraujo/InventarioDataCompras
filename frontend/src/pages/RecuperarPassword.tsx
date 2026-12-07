import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../api/supabaseClient";
import { CampoPassword } from "../components/CampoPassword";
import { CampoCodigo } from "../components/CampoCodigo";
import { mensajeErrorEdgeFunction } from "../lib/edgeFunctions";

type Paso = "email" | "codigo" | "password" | "listo";

export function RecuperarPassword() {
  const [paso, setPaso] = useState<Paso>("email");
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function pedirCodigo(e: FormEvent) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      const { data, error: errorFn } = await supabase.functions.invoke("solicitar-reset-password", {
        body: { email },
      });
      if (errorFn) throw errorFn;
      // El mensaje es siempre el mismo exista o no el correo -- a propósito,
      // para no revelar qué correos están registrados.
      setMensaje(data?.mensaje ?? "Si el correo está registrado, te llegó un código de verificación.");
      setPaso("codigo");
    } catch {
      setError("No se pudo enviar el código. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function verificarCodigo(e: FormEvent) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      const { data, error: errorFn } = await supabase.functions.invoke("verificar-codigo-reset-password", {
        body: { email, codigo },
      });
      if (errorFn) throw errorFn;
      if (data?.error) throw new Error(data.error);
      setMensaje("");
      setPaso("password");
    } catch (err) {
      setError(await mensajeErrorEdgeFunction(err, "Código incorrecto o vencido"));
    } finally {
      setEnviando(false);
    }
  }

  async function cambiarPassword(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (nuevaPassword !== confirmarPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (nuevaPassword.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    setEnviando(true);
    try {
      const { data, error: errorFn } = await supabase.functions.invoke("confirmar-reset-password", {
        body: { email, codigo, nueva_password: nuevaPassword },
      });
      if (errorFn) throw errorFn;
      if (data?.error) throw new Error(data.error);
      setPaso("listo");
    } catch (err) {
      setError(await mensajeErrorEdgeFunction(err, "No se pudo cambiar la contraseña"));
    } finally {
      setEnviando(false);
    }
  }

  function pedirOtroCodigo() {
    setPaso("email");
    setCodigo("");
    setMensaje("");
    setError("");
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <img src="/img/logo1.png" alt="Inteegra" />
        <h1>Recuperar contraseña</h1>

        {paso === "email" && (
          <form onSubmit={pedirCodigo}>
            <p className="login-subtexto">Escribe tu correo y te enviamos un código de verificación.</p>
            <div className="campo">
              <label htmlFor="email">Correo</label>
              <input
                type="email"
                id="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" disabled={enviando}>
              {enviando ? "Enviando..." : "Enviar código"}
            </button>
          </form>
        )}

        {paso === "codigo" && (
          <form onSubmit={verificarCodigo}>
            {mensaje && <div className="login-msg login-msg--ok">{mensaje}</div>}
            <div className="campo">
              <label style={{ textAlign: "center" }}>Código de verificación</label>
              <CampoCodigo value={codigo} onChange={setCodigo} autoFocus />
            </div>
            <button type="submit" disabled={enviando || !/^\d{6}$/.test(codigo)}>
              {enviando ? "Verificando..." : "Verificar código"}
            </button>
            <div className="login-links">
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  pedirOtroCodigo();
                }}
              >
                ¿No te llegó? Pedir otro código
              </a>
            </div>
          </form>
        )}

        {paso === "password" && (
          <form onSubmit={cambiarPassword}>
            <div className="login-msg login-msg--ok">Código verificado. Ya puedes poner tu contraseña nueva.</div>
            <div className="campo">
              <label htmlFor="nueva">Contraseña nueva</label>
              <CampoPassword
                id="nueva"
                required
                autoComplete="new-password"
                autoFocus
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
              />
            </div>
            <div className="campo">
              <label htmlFor="confirmar">Confirmar contraseña</label>
              <CampoPassword
                id="confirmar"
                required
                autoComplete="new-password"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={enviando}>
              {enviando ? "Cambiando..." : "Cambiar contraseña"}
            </button>
          </form>
        )}

        {paso === "listo" && (
          <div className="login-msg login-msg--ok">
            Tu contraseña fue cambiada. Ya puedes iniciar sesión con la nueva.
          </div>
        )}

        {error && <div id="login-error">{error}</div>}

        <div className="login-links">
          <Link to="/login">Volver a iniciar sesión</Link>
        </div>
      </div>
      <div className="credito-app">by Equipo Transformación Digital - Inteegra</div>
    </div>
  );
}
