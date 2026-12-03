// Anota un correo en la lista de espera del sitio. No requiere sesión.
// Responde siempre lo mismo, exista o no el correo, para no revelar quién está anotado.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function responder(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...CORS, "Content-Type": "application/json" } });
}

const FORMA_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ORIGENES = ["sitio", "instagram", "tiktok", "youtube", "correo", "prensa"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405);

  let c: { correo?: unknown; origen?: unknown; sitio_web?: unknown } = {};
  try { c = await req.json(); } catch { /* sin cuerpo */ }

  // Campo trampa: las personas no lo ven; si viene lleno, es un robot. Se le responde bien y no se guarda.
  if (c.sitio_web) return responder({ ok: true });

  const correo = String(c.correo ?? "").trim().toLowerCase();
  if (correo.length > 254 || !FORMA_CORREO.test(correo)) return responder({ error: "Revisa el correo: no parece válido." }, 400);
  const origen = ORIGENES.includes(String(c.origen)) ? String(c.origen) : "sitio";

  // La clave privilegiada cambia de nombre según la versión del proyecto
  const clave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY") ?? (() => { try { return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0] as string; } catch { return undefined; } })();
  if (!clave) return responder({ error: "El servidor no encuentra su clave interna." }, 500);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, clave);

  const { error } = await admin.from("lista_espera").upsert({ correo, origen }, { onConflict: "correo", ignoreDuplicates: true });
  if (error) return responder({ error: "No pudimos anotarte. Prueba de nuevo en un rato." }, 500);
  return responder({ ok: true });
});
