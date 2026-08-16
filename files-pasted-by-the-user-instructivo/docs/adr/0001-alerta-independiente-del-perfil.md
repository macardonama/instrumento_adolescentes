# ADR 0001: alerta de seguridad independiente del perfil

## Estado

Aceptado provisionalmente; requiere validación funcional definitiva.

## Decisión

El perfil operativo se calcula únicamente con síntomas, recursos personales y recursos familiares. La señal de seguridad se calcula de forma separada con `P5 > 0 OR P6 > 0`.

Un resultado puede tener simultáneamente `BIENESTAR_PRESERVADO` y una alerta de seguridad activa. Ningún perfil elimina, reduce ni oculta la alerta.

## Motivo

Esta decisión resuelve la tensión entre la descripción textual del Perfil 1 y el caso CP-01 del requerimiento, priorizando la regla explícita de seguridad.
