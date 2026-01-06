# 📘 Guía de Nuevas Funcionalidades - FabControl

## 🎯 Mejoras Implementadas

### 1. **Detección Inteligente de Tipo de Material**
### 2. **Trazabilidad con Órdenes de Compra**

---

## 📋 1. Tipo de Material

### **¿Qué cambió?**
Ahora puedes especificar el tipo de cada material en lugar de depender del "-" en el nombre.

### **Tipos Válidos:**
- `MATERIAL` - Materiales regulares
- `SOPORTE` - Materiales de soporte
- `ACCESORIO` - Accesorios
- `CAÑO` - Caños especiales

### **Formato CSV de Spooles (NUEVO):**

\`\`\`csv
nombre_spool;material;cantidad;prioridad;estado;pulgadas;tipo
\`\`\`

### **Ejemplos:**

#### CSV Nuevo con Tipos:
\`\`\`csv
SP-001;Caño 2";50;1;ACTUALIZADO;120.5;MATERIAL
SP-001;Soporte A10;20;1;ACTUALIZADO;120.5;SOPORTE
SP-002;Base Principal;100;2;ACTUALIZADO;85.3;MATERIAL
SP-002;Accesorio X200;10;2;ACTUALIZADO;85.3;ACCESORIO
SP-003;Caño 3";75;1;HOLD;200;CAÑO
SP-003;Conector Y;15;1;HOLD;200;ACCESORIO
\`\`\`

#### CSV Antiguo (Sigue Funcionando):
\`\`\`csv
SP-001;Caño 2";50;1;ACTUALIZADO;120.5
SP-001;Soporte-A10;20;1;ACTUALIZADO;120.5
SP-002;Base Principal;100;2;ACTUALIZADO;85.3
\`\`\`

### **Ventajas:**
- ✅ No dependes de convenciones de nombres (ya no necesitas "-")
- ✅ Más preciso y flexible
- ✅ 100% retrocompatible
- ✅ Puedes agregar más tipos en el futuro

### **¿Cómo se Usa?**

1. **Cargar CSV con tipo (recomendado):**
   - Agrega una columna más al final con el tipo
   - Ejemplo: `SP-001;Material X;100;1;ACTUALIZADO;50;MATERIAL`

2. **Cargar CSV antiguo:**
   - Sigue usando el formato anterior sin tipo
   - El sistema detectará soportes por el "-" como antes
   - Ejemplo: `SP-001;Soporte-X;100;1;ACTUALIZADO;50`

---

## 🛒 2. Orden de Compra

### **¿Qué cambió?**
Ahora puedes agregar el número de orden de compra a los materiales de almacenes proyectados.

### **Formato CSV de Almacenes Proyectados (NUEVO):**

\`\`\`csv
material;cantidad;fecha_llegada;orden_compra
\`\`\`

### **Ejemplos:**

#### CSV Nuevo con Orden de Compra:
\`\`\`csv
Caño 2";150.5;15/01/2025;OC-2025-001
Soporte A10;200;20/01/2025;OC-2025-002
Base Principal;300;18/01/2025;OC-2025-001
Accesorio X200;50;25/01/2025;OC-2025-003
Conector Y;100;15/01/2025;OC-2025-001
\`\`\`

#### CSV Antiguo (Sigue Funcionando):
\`\`\`csv
Caño 2";150.5;15/01/2025
Soporte A10;200;20/01/2025
Base Principal;300;18/01/2025
\`\`\`

### **Ventajas:**
- ✅ Trazabilidad completa de cada material
- ✅ Coordinación fácil con departamento de compras
- ✅ Saber qué OC traerá cada material
- ✅ Se exporta automáticamente a Excel

### **¿Dónde se Aplica?**

Solo en los **almacenes proyectados** (con fecha de llegada):
- ✅ Almacén Terciario
- ✅ Almacén Cuaternario
- ✅ Almacén Quinario
- ✅ Almacén Senario
- ✅ Almacén Septenario

**NO aplica** para:
- ❌ Almacén Principal (stock actual)
- ❌ Almacén Secundario (stock actual)

---

## 📊 3. Visualización de Resultados

### **En el Dashboard:**

Los resultados ahora muestran:
- Tipo de material (cuando está disponible)
- Orden de compra (cuando está disponible)

### **En Exportación Excel:**

La hoja **"Materiales por Soporte"** ahora incluye:
- Nueva columna: **"Órdenes de Compra"**
- Formato: `Terciario: OC-2025-001; Quinario: OC-2025-003`

---

## 🔄 4. Migración de Datos Existentes

### **Opción 1: No Hacer Nada (Más Fácil)**
- Tus CSVs actuales seguirán funcionando exactamente igual
- El sistema usará la detección por "-" como antes

### **Opción 2: Migrar Gradualmente (Recomendado)**
1. Empieza agregando tipos a los nuevos spooles
2. Mantén los antiguos sin tipo
3. Ambos funcionarán juntos sin problemas

### **Opción 3: Migrar Todo (Más Trabajo)**
1. Revisa todos tus CSVs de spooles
2. Agrega la columna de tipo
3. Especifica el tipo correcto para cada material

---

## 💡 5. Casos de Uso Reales

### **Caso 1: Material sin "-" que es Soporte**

**Antes:**
\`\`\`csv
SP-001;Soporte Base 100;20;1;ACTUALIZADO;50
\`\`\`
❌ No se detectaba como soporte porque no tiene "-"

**Ahora:**
\`\`\`csv
SP-001;Soporte Base 100;20;1;ACTUALIZADO;50;SOPORTE
\`\`\`
✅ Se detecta correctamente como soporte

---

### **Caso 2: Tracking de Órdenes de Compra**

**Escenario:** Llegaron materiales de 3 órdenes diferentes

\`\`\`csv
Material A;100;10/01/2025;OC-2025-001
Material B;200;10/01/2025;OC-2025-001
Material C;150;15/01/2025;OC-2025-002
Material D;300;20/01/2025;OC-2025-003
\`\`\`

**Resultado:**
- Al analizar, sabrás exactamente de qué OC viene cada material
- Puedes coordinar con compras para priorizar OCs
- En el Excel verás: "Terciario: OC-2025-001"

---

## 🎓 6. Tips y Buenas Prácticas

### **Para Tipos de Material:**

1. **Sé Consistente:** 
   - Usa siempre mayúsculas: `SOPORTE`, no `soporte`
   - El sistema lo normaliza, pero es mejor ser consistente

2. **Usa los 4 Tipos:**
   - `MATERIAL` - Para materiales base generales
   - `SOPORTE` - Para todo lo que es soporte estructural
   - `ACCESORIO` - Para piezas complementarias
   - `CAÑO` - Para tubería y caños especiales

3. **Retrocompatibilidad:**
   - No necesitas actualizar todo de golpe
   - Los CSVs sin tipo siguen funcionando
   - Agrega tipos solo cuando sea útil

### **Para Órdenes de Compra:**

1. **Formato Claro:**
   - Usa un formato consistente: `OC-YYYY-NNN`
   - Ejemplo: `OC-2025-001`, `OC-2025-002`

2. **Coordinación:**
   - Comparte las OCs con tu equipo de compras
   - Usa el mismo formato que ellos usan

3. **Múltiples OCs:**
   - Si un material viene en varias OCs, usa la principal
   - O crea registros separados en el CSV

---

## ❓ 7. FAQ

### **P: ¿Tengo que actualizar mis CSVs existentes?**
**R:** No, tus CSVs actuales siguen funcionando sin cambios.

### **P: ¿Qué pasa si no pongo tipo?**
**R:** El sistema usa la detección antigua (busca "-" en el nombre).

### **P: ¿Qué pasa si pongo un tipo inválido?**
**R:** Se ignora y se usa la detección antigua como fallback.

### **P: ¿Las órdenes de compra son obligatorias?**
**R:** No, son opcionales. Si no las pones, simplemente no aparecerán.

### **P: ¿Puedo usar órdenes de compra en almacenes primario y secundario?**
**R:** No, solo en almacenes proyectados (con fecha de llegada).

### **P: ¿Cambia la lógica de análisis?**
**R:** No, la lógica es exactamente la misma. Solo cambia cómo se detectan los soportes.

---

## 🚀 8. Empezando

### **Paso 1: Prueba con un CSV Pequeño**

Crea un archivo test con el nuevo formato:

\`\`\`csv
TEST-001;Material Prueba;100;1;ACTUALIZADO;50;MATERIAL
TEST-001;Soporte Prueba;20;1;ACTUALIZADO;50;SOPORTE
\`\`\`

### **Paso 2: Carga y Analiza**

1. Carga el CSV en "Gestión de Spooles"
2. Ve a "Análisis de Fabricación"
3. Ejecuta el análisis
4. Verifica que funcione correctamente

### **Paso 3: Prueba Órdenes de Compra**

Crea un archivo para almacén terciario:

\`\`\`csv
Material Prueba;200;15/01/2025;OC-TEST-001
Soporte Prueba;50;15/01/2025;OC-TEST-001
\`\`\`

### **Paso 4: Exporta y Verifica**

1. Exporta los resultados a Excel
2. Abre la hoja "Materiales por Soporte"
3. Verifica que aparezca la columna "Órdenes de Compra"

---

## 📞 Soporte

Si tienes dudas o problemas:
1. Verifica que tu CSV tenga el formato correcto
2. Revisa que los separadores sean punto y coma (;)
3. Asegúrate de usar puntos (.) para decimales, no comas

---

## 📝 Resumen de Cambios

| Funcionalidad | Antes | Ahora | Retrocompatible |
|--------------|-------|-------|-----------------|
| Detección de Soportes | Por "-" en nombre | Por tipo + fallback a "-" | ✅ Sí |
| Formato CSV Spooles | 6 campos | 7 campos (tipo opcional) | ✅ Sí |
| Formato CSV Proyectados | 3 campos | 4 campos (OC opcional) | ✅ Sí |
| Exportación Excel | Sin OC | Con columna "Órdenes de Compra" | ✅ Sí |

---

**Versión:** 2.0  
**Fecha:** Diciembre 2025  
**Estado:** ✅ Implementado y Funcionando
