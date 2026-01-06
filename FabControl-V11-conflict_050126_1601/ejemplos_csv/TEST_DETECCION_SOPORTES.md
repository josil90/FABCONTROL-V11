# 🧪 Prueba de Detección Inteligente de Soportes

## Objetivo
Verificar que la nueva detección de soportes funciona correctamente usando el campo `tipo`.

---

## Caso de Prueba 1: Material sin "-" marcado como SOPORTE

### Spooles (con tipo):
\`\`\`csv
TEST-001;Material Principal;100;1;ACTUALIZADO;50;MATERIAL
TEST-001;Soporte Base 100;20;1;ACTUALIZADO;50;SOPORTE
\`\`\`

### Stock Principal:
\`\`\`csv
Material Principal;150
\`\`\`

### Stock Secundario:
\`\`\`csv
(vacío - no hay stock)
\`\`\`

### ✅ Resultado Esperado:
- **Spool TEST-001**: 
  - Estado: `MATERIAL OK, FALTA SOPORTE`
  - Razón: Solo falta "Soporte Base 100" que es de tipo SOPORTE
  - Material Principal: Disponible ✓
  - Soporte Base 100: Faltante (pero es SOPORTE)

---

## Caso de Prueba 2: Material con "-" pero tipo MATERIAL

### Spooles (con tipo):
\`\`\`csv
TEST-002;Material-Principal-A;100;1;ACTUALIZADO;50;MATERIAL
TEST-002;Conector;20;1;ACTUALIZADO;50;ACCESORIO
\`\`\`

### Stock:
\`\`\`csv
Conector;50
\`\`\`

### ✅ Resultado Esperado:
- **Spool TEST-002**: 
  - Estado: `ACTUALIZADO` (falta material regular)
  - Razón: Aunque "Material-Principal-A" tiene "-", su tipo es MATERIAL, no SOPORTE
  - Material-Principal-A: Faltante ✗
  - Conector: Disponible ✓

---

## Caso de Prueba 3: Método Antiguo (sin tipo)

### Spooles (SIN tipo - formato antiguo):
\`\`\`csv
TEST-003;Material Principal;100;1;ACTUALIZADO;50
TEST-003;Soporte-Base-100;20;1;ACTUALIZADO;50
\`\`\`

### Stock:
\`\`\`csv
Material Principal;150
\`\`\`

### ✅ Resultado Esperado:
- **Spool TEST-003**: 
  - Estado: `MATERIAL OK, FALTA SOPORTE`
  - Razón: Fallback a detección antigua - "Soporte-Base-100" contiene "-"
  - Material Principal: Disponible ✓
  - Soporte-Base-100: Faltante (detectado como soporte por "-")

---

## Caso de Prueba 4: Múltiples Materiales Faltantes (Mixto)

### Spooles (con tipo):
\`\`\`csv
TEST-004;Material A;100;1;ACTUALIZADO;50;MATERIAL
TEST-004;Material B;50;1;ACTUALIZADO;50;MATERIAL
TEST-004;Soporte X;20;1;ACTUALIZADO;50;SOPORTE
TEST-004;Soporte Y;15;1;ACTUALIZADO;50;SOPORTE
\`\`\`

### Stock:
\`\`\`csv
Material A;100
\`\`\`

### ✅ Resultado Esperado:
- **Spool TEST-004**: 
  - Estado: `ACTUALIZADO` (NO "FALTA SOPORTE")
  - Razón: Faltan MATERIAL B + soportes (no solo soportes)
  - Material A: Disponible ✓
  - Material B: Faltante ✗ (es MATERIAL, no soporte)
  - Soporte X: Faltante ✗ (es SOPORTE)
  - Soporte Y: Faltante ✗ (es SOPORTE)

---

## Caso de Prueba 5: Solo Soportes Faltantes

### Spooles (con tipo):
\`\`\`csv
TEST-005;Material Base;100;1;ACTUALIZADO;50;MATERIAL
TEST-005;Soporte Lateral;20;1;ACTUALIZADO;50;SOPORTE
TEST-005;Soporte Frontal;15;1;ACTUALIZADO;50;SOPORTE
\`\`\`

### Stock:
\`\`\`csv
Material Base;100
\`\`\`

### ✅ Resultado Esperado:
- **Spool TEST-005**: 
  - Estado: `MATERIAL OK, FALTA SOPORTE` ⭐
  - Razón: Solo faltan soportes (ambos tipo SOPORTE)
  - Material Base: Disponible ✓
  - Soporte Lateral: Faltante (tipo SOPORTE) ✗
  - Soporte Frontal: Faltante (tipo SOPORTE) ✗

---

## 🎯 Resumen de Comportamientos

| Caso | Tipo definido | Contiene "-" | ¿Es Soporte? | Método |
|------|---------------|--------------|--------------|--------|
| Material con tipo SOPORTE | ✅ Sí | ❌ No | ✅ Sí | Tipo |
| Material con tipo MATERIAL y "-" | ✅ Sí | ✅ Sí | ❌ No | Tipo |
| Material sin tipo con "-" | ❌ No | ✅ Sí | ✅ Sí | Fallback |
| Material sin tipo sin "-" | ❌ No | ❌ No | ❌ No | Fallback |

---

## 📝 Instrucciones de Prueba

1. **Cargar Spooles:**
   - Copiar CSV de prueba en "Cargar datos masivamente"
   - Verificar que se carguen correctamente

2. **Cargar Stock:**
   - Cargar en Almacén Principal
   - Dejar Almacén Secundario vacío (o agregar según caso)

3. **Ejecutar Análisis:**
   - Ir a "Análisis de Fabricación"
   - Click en "Iniciar Análisis de Fabricación"

4. **Verificar Resultados:**
   - Buscar el TEST en "Spooles No Fabricables"
   - Verificar que el estado sea el esperado
   - Expandir para ver materiales faltantes

---

## ✅ Cambios Implementados

**Archivos modificados:**
- `/app/app/page.tsx`

**Cambios realizados:**
1. ✅ Agregado campo `type` a `missingMaterials` (3 ubicaciones)
2. ✅ Agregado campo `type` a `cannotProduce` (6 ubicaciones)
3. ✅ Función `isSupportMaterial()` ya implementada
4. ✅ Lógica de detección actualizada (5 ubicaciones)

**Total de ubicaciones actualizadas:** 14

---

## 🐛 Problema Original

**Antes:**
- Solo detectaba soportes si el nombre contenía "-"
- No podía marcar materiales sin "-" como soportes
- Ejemplo: "Soporte Base 100" (sin "-") no se detectaba

**Ahora:**
- Detecta por campo `type` primero
- Fallback a "-" si no hay tipo
- "Soporte Base 100" con `type=SOPORTE` se detecta correctamente ✅

---

## 📊 Estado "MATERIAL OK, FALTA SOPORTE"

**Se asigna cuando:**
1. ✅ El spool NO se puede fabricar completamente
2. ✅ Hay materiales faltantes
3. ✅ **TODOS** los materiales faltantes son de tipo SOPORTE
4. ✅ El estado del spool es "ACTUALIZADO" (no HOLD)

**NO se asigna cuando:**
- ❌ Falta al menos 1 material que NO es soporte
- ❌ El spool está en HOLD
- ❌ El spool se puede fabricar completamente
