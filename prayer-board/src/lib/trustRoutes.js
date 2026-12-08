// Shared by the React routes and the build-time static pages in scripts/prerender.mjs,
// so the generated head and the client head cannot drift.
export const LEGAL_NOTE = 'Texto pendiente de revisión legal.';

export const TRUST_ROUTES = {
  about: {
    path: '/about',
    label: 'Acerca de',
    title: 'Acerca de Prayer Board',
    description: 'Quién opera Prayer Board, para qué existe el muro de oración y cómo contactar al responsable.',
    heading: 'Acerca de Prayer Board',
    intro: 'Prayer Board es un muro de oración comunitario operado por Adrian Alexander Alvarez Gonzalez; cualquiera puede leer las peticiones y orar por los demás.',
    updated: null,
  },
  privacy: {
    path: '/privacy',
    label: 'Privacidad',
    title: 'Privacidad | Prayer Board',
    description: 'Qué datos guarda Prayer Board, para qué se usan, cuánto tiempo se conservan y cómo ejercer tus derechos.',
    heading: 'Política de privacidad',
    intro: 'Este aviso explica qué datos personales trata Prayer Board, para qué los usa y qué puedes hacer con ellos.',
    updated: 'diciembre de 2026',
  },
  terms: {
    path: '/terms',
    label: 'Términos',
    title: 'Términos de uso | Prayer Board',
    description: 'Reglas de uso, contenido, moderación, garantías y ley aplicable de Prayer Board.',
    heading: 'Términos de uso',
    intro: 'Al usar Prayer Board aceptas estos términos, regidos por las leyes de la República Dominicana.',
    updated: 'diciembre de 2026',
  },
  moderation: {
    path: '/moderation',
    label: 'Moderación',
    title: 'Moderación y anonimato | Prayer Board',
    description: 'Cómo se ocultan o archivan las peticiones, cómo reportar contenido y qué significa publicar de forma anónima.',
    heading: 'Moderación y anonimato',
    intro: 'Los administradores pueden ocultar o archivar peticiones y eliminar comentarios; la persona autora puede pedir la eliminación de su petición por correo.',
    updated: 'diciembre de 2026',
  },
  contact: {
    path: '/contact',
    label: 'Contacto',
    title: 'Contacto | Prayer Board',
    description: 'Escribe al responsable de Prayer Board para consultas, reportes o solicitudes sobre tus datos.',
    heading: 'Contacto',
    intro: 'Para cualquier consulta, reporte o solicitud sobre tus datos, escribe a adrian.aalvarezgonz@gmail.com.',
    updated: null,
  },
};
