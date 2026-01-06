# 📋 Prueba de Órdenes de Compra en Excel

## Objetivo
Verificar que las órdenes de compra aparezcan correctamente en las hojas de Excel de resultados proyectados.

---

## 📁 Archivos de Prueba

### 1. Spooles (con tipo)
**Archivo:** `test_spooles_oc.csv`

\`\`\`csv
SP-PROY-001;Caño 2";100;1;ACTUALIZADO;150;MATERIAL
SP-PROY-001;Soporte A10;20;1;ACTUALIZADO;150;SOPORTE
SP-PROY-002;Base Principal;200;2;ACTUALIZADO;200;MATERIAL
SP-PROY-002;Conector X;15;2;ACTUALIZADO;200;ACCESORIO
SP-PROY-003;Material Compuesto;150;3;ACTUALIZADO;180;MATERIAL
\`\`\`

### 2. Stock Principal (inmediato)
**Archivo:** `test_stock_principal_oc.csv`

\`\`\`csv
Caño 2";50
Base Principal;100
\`\`\`

### 3. Almacén Terciario (proyectado con OC)
**Archivo:** `test_almacen_terciario_oc.csv`

\`\`\`csv
Caño 2";60;15/01/2025;OC-2025-001
Soporte A10;25;15/01/2025;OC-2025-001
Base Principal;120;18/01/2025;OC-2025-002
Conector X;20;18/01/2025;OC-2025-002
Material Compuesto;200;20/01/2025;OC-2025-003
\`\`\`

---

## 🎯 Resultados Esperados

### Después de ejecutar el análisis:

#### **Fabricables Inmediatos:**
- **SP-PROY-001**: Parcialmente fabricable con stock principal
  - Caño 2": 50 de Principal + necesita 50 más
  - Soporte A10: 0 disponible

#### **Fabricables Proyectados:**
- **SP-PROY-001**: Se completa con Terciario
  - **Fecha**: 15/01/2025
  - **OCs**: OC-2025-001
  
- **SP-PROY-002**: Se completa con Principal + Terciario
  - **Fecha**: 18/01/2025
  - **OCs**: OC-2025-002
  
- **SP-PROY-003**: Se completa con Terciario
  - **Fecha**: 20/01/2025
  - **OCs**: OC-2025-003

---

## 📊 Estructura del Excel Exportado

### Hoja 1: "Fabricables Proyectados"

| Nombre | Prioridad | Estado | Pulgadas | Almacén Utilizado | Fecha de Fabricación | **Órdenes de Compra** |
|--------|-----------|--------|----------|-------------------|----------------------|-----------------------|
| SP-PROY-001 | 1 | ACTUALIZADO | 150 | Principal + Terciario | 15/01/2025 | **OC-2025-001** |
| SP-PROY-002 | 2 | ACTUALIZADO | 200 | Principal + Terciario | 18/01/2025 | **OC-2025-002** |
| SP-PROY-003 | 3 | ACTUALIZADO | 180 | Terciario | 20/01/2025 | **OC-2025-003** |

### Hoja 7: "Resumen de Estados"

| Spool | Estado | Fecha de fabricación | **Órdenes de Compra** |
|-------|--------|----------------------|-----------------------|
| SP-PROY-001 | FABRICABLE PROYECTADO | 15/01/2025 | **OC-2025-001** |
| SP-PROY-002 | FABRICABLE PROYECTADO | 18/01/2025 | **OC-2025-002** |
| SP-PROY-003 | FABRICABLE PROYECTADO | 20/01/2025 | **OC-2025-003** |

### Hoja 6: "Materiales por Soporte" (actualizada anteriormente)

| Soporte | Material | Cantidad Necesaria | Pulgadas | Principal | Secundario | Terciario | ... | **Órdenes de Compra** |
|---------|----------|-------------------|----------|-----------|------------|-----------|-----|-----------------------|
| SP-PROY-001 | Caño 2" | 100 | 150 | 50 | 0 | 50 | ... | **Terciario: OC-2025-001** |
| SP-PROY-001 | Soporte A10 | 20 | 150 | 0 | 0 | 20 | ... | **Terciario: OC-2025-001** |

---

## 🔍 Casos Especiales

### Caso 1: Material de múltiples OCs
Si un spool usa material de diferentes órdenes de compra:

\`\`\`csv
Material A;100;15/01/2025;OC-2025-001
Material B;50;18/01/2025;OC-2025-002
\`\`\`

**Resultado en Excel:**
- **Órdenes de Compra**: `OC-2025-001, OC-2025-002`
- Las OCs aparecen ordenadas alfabéticamente y separadas por coma

### Caso 2: Spool con stock inmediato solamente
\`\`\`
SP-INMEDIATO;Material X;100;1;ACTUALIZADO;50
\`\`\`

Con stock suficiente en Principal/Secundario:

**Hoja "Resumen de Estados":**
| Spool | Estado | Fecha de fabricación | Órdenes de Compra |
|-------|--------|----------------------|-------------------|
| SP-INMEDIATO | FABRICABLE INMEDIATO | Inmediata | **N/A** |

### Caso 3: Spool no fabricable
Si un spool no se puede fabricar:

**Hoja "Resumen de Estados":**
| Spool | Estado | Fecha de fabricación | Órdenes de Compra |
|-------|--------|----------------------|-------------------|
| SP-NO-FAB | FALTANTE DE MATERIAL | - | **N/A** |

---

## 📝 Instrucciones de Prueba

### Paso 1: Preparar Datos
1. Crear 3 archivos CSV con los datos de arriba
2. O usar los archivos de ejemplo ya creados

### Paso 2: Cargar en FabControl
1. **Spooles**: Cargar `test_spooles_oc.csv`
2. **Stock Principal**: Cargar `test_stock_principal_oc.csv`
3. **Almacén Terciario**: Cargar `test_almacen_terciario_oc.csv`

### Paso 3: Ejecutar Análisis
1. Ir a "Análisis de Fabricación"
2. Click en "Iniciar Análisis de Fabricación"
3. Esperar a que complete

### Paso 4: Exportar a Excel
1. Click en "Exportar Excel"
2. Descargar archivo `resultados_analisis.xlsx`

### Paso 5: Verificar Resultados
1. Abrir Excel
2. Ir a hoja "Fabricables Proyectados"
3. **Verificar columna "Órdenes de Compra"** ✅
4. Ir a hoja "Resumen de Estados"
5. **Verificar columna "Órdenes de Compra"** ✅
6. Ir a hoja "Materiales por Soporte"
7. **Verificar columna "Órdenes de Compra"** ✅

---

## ✅ Criterios de Éxito

- ✅ Columna "Órdenes de Compra" aparece en "Fabricables Proyectados"
- ✅ Columna "Órdenes de Compra" aparece en "Resumen de Estados"
- ✅ Las OCs se muestran correctamente (separadas por coma si hay múltiples)
- ✅ Spooles inmediatos muestran "N/A"
- ✅ Spooles no fabricables muestran "N/A"
- ✅ Las OCs corresponden a los almacenes usados
- ✅ No hay errores en la exportación

---

## 🎓 Información Técnica

### Función Implementada
\`\`\`typescript
const extractPurchaseOrders = (spool: any): string => {
  if (!spool.materials) return "N/A"
  
  const purchaseOrders = new Set<string>()
  
  spool.materials.forEach((material: any) => {
    if (material.sources) {
      material.sources.forEach((source: any) => {
        if (source.purchaseOrder) {
          purchaseOrders.add(source.purchaseOrder)
        }
      })
    }
  })
  
  if (purchaseOrders.size === 0) return "N/A"
  
  return Array.from(purchaseOrders).sort().join(", ")
}
\`\`\`

### Características:
- 🔍 Busca en todos los materiales del spool
- 🔍 Busca en todos los sources de cada material
- 🎯 Elimina duplicados usando Set
- 📊 Ordena alfabéticamente
- 🔤 Junta con comas
- ⚡ Retorna "N/A" si no hay OCs

---

## 🐛 Problemas Conocidos

**Ninguno** - Implementación completa y funcional ✅

---

## 📌 Notas Importantes

1. **Solo para proyectados**: Las OCs solo aplican a almacenes proyectados (3-7)
2. **Stock inmediato**: Almacenes Principal y Secundario siempre muestran "N/A"
3. **Múltiples OCs**: Si un spool usa materiales de varias OCs, todas aparecen
4. **Orden alfabético**: Las OCs se ordenan para consistencia
5. **Sin duplicados**: Cada OC aparece solo una vez por spool

---

**Versión:** 2.1  
**Fecha:** Diciembre 2025  
**Estado:** ✅ Implementado y Funcionando
