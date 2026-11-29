import { z } from 'zod';

const nombre = z
  .string()
  .trim()
  .min(1, 'El nombre es obligatorio')
  .max(80, 'El nombre no puede exceder 80 caracteres');

const orden = z
  .number()
  .int('El orden debe ser un entero')
  .min(0, 'El orden debe ser mayor o igual a 0')
  .default(0);

const activo = z.boolean().default(true);

const opcion = z.object({
  nombre,
  orden,
  activo,
});

const grupoOpciones = z
  .object({
    nombre,
    obligatorio: z.boolean().default(false),
    permite_multiple: z.boolean().default(false),
    orden,
    activo,
    opciones: z
      .array(opcion)
      .max(20, 'Un grupo no puede tener más de 20 opciones')
      .superRefine((opciones, contexto) => {
        const vistos = new Set<string>();
        for (const opcionActual of opciones) {
          const clave = opcionActual.nombre.toLocaleLowerCase('es');
          if (vistos.has(clave)) {
            contexto.addIssue({
              code: z.ZodIssueCode.custom,
              message: 'Los nombres de opción deben ser únicos dentro de cada grupo',
            });
            return;
          }
          vistos.add(clave);
        }
      }),
  })
  .superRefine((grupo, contexto) => {
    if (grupo.activo && !grupo.opciones.some((opcionActual) => opcionActual.activo)) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Un grupo activo debe tener al menos una opción activa',
        path: ['opciones'],
      });
    }
  });

export const esquemaConfiguracionOpciones = z.object({
  grupos: z
    .array(grupoOpciones)
    .max(10, 'Un platillo no puede tener más de 10 grupos')
    .superRefine((grupos, contexto) => {
      const vistos = new Set<string>();
      for (const [indice, grupoActual] of grupos.entries()) {
        const clave = grupoActual.nombre.toLocaleLowerCase('es');
        if (vistos.has(clave)) {
          contexto.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Los nombres de grupo deben ser únicos por platillo',
            path: [indice, 'nombre'],
          });
          return;
        }
        vistos.add(clave);
      }
    }),
});

export type OpcionEntrada = z.infer<typeof opcion>;
export type GrupoOpcionesEntrada = z.infer<typeof grupoOpciones>;
export type ConfiguracionOpcionesEntrada = z.infer<typeof esquemaConfiguracionOpciones>;
