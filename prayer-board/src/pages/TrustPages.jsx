import React from 'react';
import Header from '../components/Header';
import { usePageMeta } from '../hooks/usePageMeta';
import { TRUST_ROUTES } from '../lib/trustRoutes';
import './TrustPages.css';

const OPERATOR = 'Adrian Alexander Alvarez Gonzalez';
const CONTACT_EMAIL = 'adrian.aalvarezgonz@gmail.com';

const ContactLink = () => (
  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
);

function About() {
  return (
    <>
      <p>
        Prayer Board es un muro de oración comunitario bilingüe. Cualquier persona puede leer las
        peticiones publicadas, orar por ellas, comentar y compartir una petición propia, con una
        cuenta o como invitado.
      </p>
      <p>
        El proyecto existe para dar a una comunidad un lugar sencillo y recogido donde pedir
        oración y acompañar a otros. No es una iglesia, una organización benéfica ni una entidad
        legal: es un proyecto personal operado por {OPERATOR}.
      </p>
      <h2>Contacto</h2>
      <p>
        Para dudas, reportes o solicitudes sobre tus datos, escribe a <ContactLink />.
      </p>
    </>
  );
}

function Privacy() {
  return (
    <>
      <p>
        Este aviso explica qué datos personales trata Prayer Board, para qué los usa y qué puedes
        hacer con ellos. El responsable del tratamiento es {OPERATOR}.
      </p>

      <h2>Datos que se guardan</h2>
      <ul>
        <li>Cuenta: correo electrónico, nombre visible y contraseña cifrada.</li>
        <li>Contenido: peticiones de oración, comentarios, testimonios y sus fechas.</li>
        <li>
          Identidad de invitado y sesión: un identificador persistente en el almacenamiento del
          navegador permite editar o eliminar tus propios comentarios sin cuenta; el nombre que
          escribes como invitado también se guarda allí para no pedirlo en cada comentario. La sesión
          y las preferencias de idioma y tema también se guardan en el navegador.
        </li>
        <li>Datos técnicos de uso y errores descritos abajo.</li>
      </ul>

      <h2>Para qué se usan</h2>
      <p>
        Para mostrar el muro, guardar y moderar el contenido, mantener tu sesión, recordar tus
        preferencias, responder a tus solicitudes y detectar fallos. No vendemos datos personales
        ni mostramos publicidad.
      </p>

      <h2>Analítica y errores</h2>
      <p>
        El sitio usa Vercel Analytics para métricas agregadas de visitas y Sentry para registrar
        errores técnicos. Estos servicios pueden recibir datos técnicos como la página visitada, el
        tipo de dispositivo, el navegador y el mensaje de error. No se usan para identificar
        públicamente a una persona.
      </p>

      <h2>Conservación</h2>
      <p>
        Los datos se conservan hasta que solicites su eliminación, salvo que deban mantenerse para
        cumplir una obligación legal o resolver un abuso. Al eliminar una petición, el contenido
        deja de mostrarse en el muro, pero el registro se marca como eliminado y puede conservarse
        en la base de datos y en copias de seguridad. Los registros técnicos también pueden
        conservarse por más tiempo.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Puedes solicitar acceso, corrección o eliminación de tus datos, y oponerte a su tratamiento,
        escribiendo a <ContactLink />. Indica el correo de tu cuenta o el contenido que quieres
        gestionar para poder localizarlo. Las peticiones publicadas no se pueden editar ni eliminar
        desde la cuenta: si necesitas retirar una, escribe al responsable.
      </p>

      <h2>Encargados y procesamiento internacional</h2>
      <p>
        El sitio y la API se alojan en Vercel y Render, y la base de datos en MongoDB Atlas. Estos
        proveedores pueden procesar datos fuera de la República Dominicana. Las fuentes tipográficas
        se cargan desde Google Fonts.
      </p>

      <h2>Cambios</h2>
      <p>
        Este aviso puede cambiar cuando cambie el servicio. Última actualización: diciembre de 2026.
      </p>
    </>
  );
}

function Terms() {
  return (
    <>
      <p>
        Al usar Prayer Board aceptas estos términos. El servicio lo opera {OPERATOR} y se ofrece
        desde la República Dominicana.
      </p>

      <h2>Uso aceptable</h2>
      <ul>
        <li>No publiques contenido ilegal, de odio, acosador, difamatorio o spam.</li>
        <li>No suplantes a otra persona ni publiques datos personales de terceros sin permiso.</li>
        <li>No intentes interrumpir, sobrecargar o acceder sin autorización al servicio.</li>
        <li>No uses el muro para publicidad, colectas o promesas de sanidad o dinero.</li>
      </ul>

      <h2>Tu contenido</h2>
      <p>
        Conservas la titularidad de lo que publicas y nos das permiso para mostrarlo, almacenarlo y
        moderarlo dentro del servicio. Eres responsable de lo que escribes y de que tengas derecho a
        compartirlo.
      </p>

      <h2>Moderación</h2>
      <p>
        Los administradores pueden ocultar o archivar peticiones y eliminar comentarios. No hay una
        revisión previa garantizada: el contenido puede publicarse antes de ser revisado. Consulta
        la página de moderación para saber cómo funciona y cómo reportar.
      </p>

      <h2>Garantías y disponibilidad</h2>
      <p>
        El servicio se ofrece «tal cual» y «según disponibilidad», sin garantías de funcionamiento
        ininterrumpido, exactitud o conservación del contenido. Podemos cambiar o suspender el
        servicio.
      </p>

      <h2>Ley aplicable</h2>
      <p>
        Estos términos se rigen por las leyes de la República Dominicana. Cualquier controversia se
        someterá a los tribunales competentes de ese país.
      </p>

      <h2>Cambios</h2>
      <p>
        Podemos actualizar estos términos. Última actualización: diciembre de 2026.
      </p>
    </>
  );
}

function Moderation() {
  return (
    <>
      <p>
        Prayer Board es un espacio público. La moderación busca proteger a las personas que piden
        oración, no revisar cada palabra antes de publicarla.
      </p>

      <h2>Cómo funciona</h2>
      <ul>
        <li>
          Un administrador puede ocultar una petición y eliminar un comentario para retirarlos del
          muro. La persona autora también puede eliminar su propio comentario.
        </li>
        <li>
          Un administrador puede archivar una petición para sacarla del listado de peticiones
          abiertas sin borrar su historial.
        </li>
        <li>La persona autora puede marcar su petición como respondida y añadir un testimonio.</li>
        <li>
          La persona autora no puede editar ni eliminar su petición desde el muro: puede pedir su
          eliminación escribiendo al responsable.
        </li>
        <li>No hay una revisión previa garantizada de todo el contenido.</li>
      </ul>

      <h2>Cómo reportar</h2>
      <p>
        Escribe a <ContactLink /> con el enlace de la petición o del comentario y el motivo del
        reporte. Revisaremos el contenido y podremos ocultar la petición, eliminar el comentario o
        pedir contexto.
      </p>

      <h2>Qué significa «anónimo»</h2>
      <p>
        Una petición anónima no muestra tu nombre en el muro. Si publicas con una cuenta, la
        petición queda vinculada a ella internamente, pero no puedes editarla ni eliminarla desde el
        muro: para retirarla, escribe al responsable. El identificador de invitado vive en el
        almacenamiento del navegador y no se muestra a los demás.
      </p>
    </>
  );
}

function Contact() {
  return (
    <>
      <p>
        Para cualquier consulta sobre Prayer Board, escribe a <ContactLink />.
      </p>
      <h2>Qué incluir</h2>
      <ul>
        <li>El enlace de la petición o del comentario, si el mensaje trata sobre contenido.</li>
        <li>El correo de tu cuenta, si el mensaje trata sobre tus datos.</li>
        <li>Una descripción breve y clara del motivo.</li>
      </ul>
      <p>
        No prometemos un plazo de respuesta, pero leeremos todos los mensajes. Para solicitudes de
        privacidad, consulta también la página de privacidad.
      </p>
    </>
  );
}

const CONTENT = {
  about: About,
  privacy: Privacy,
  terms: Terms,
  moderation: Moderation,
  contact: Contact,
};

const TrustPages = ({ page }) => {
  const entry = TRUST_ROUTES[page] || TRUST_ROUTES.about;

  // The copy on these pages is Spanish-only, so the document language is Spanish
  // regardless of the UI locale the visitor picked. English trust pages are
  // deferred: Spanish-first is the accepted document decision (ADR 0001) and the
  // owner was unavailable to approve translating legal copy.
  usePageMeta({
    title: entry.title,
    description: entry.description,
    path: entry.path,
    language: 'es',
  });

  const Content = CONTENT[page] || CONTENT.about;

  return (
    <div className="trust-page">
      <Header />
      <main className="trust-content" id="main" tabIndex={-1}>
        <header className="trust-header">
          <h1 className="trust-title">{entry.heading}</h1>
          {entry.updated && <p className="trust-updated">Última actualización: {entry.updated}</p>}
        </header>
        <div className="trust-body">
          <Content />
        </div>
      </main>
    </div>
  );
};

export default TrustPages;
