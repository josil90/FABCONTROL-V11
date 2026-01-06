"use client"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Factory,
  Warehouse,
  BarChart3,
  Upload,
  Trash2,
  RotateCcw,
  FileSpreadsheet,
  Cog,
  Menu,
  X,
  CheckCircle,
  AlertCircle,
  Clock,
  Sun,
  Moon,
  Search,
  ChevronDown,
  ChevronUp,
  Calendar,
  XCircle,
  TrendingUp,
  Package,
  AlertTriangle,
  Activity,
  Gauge,
  Target,
  Zap,
  Layers,
} from "lucide-react"
// Actualizar las importaciones de Chart.js para incluir los componentes necesarios para el gráfico de líneas
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  LineElement,
  PointElement,
  Filler,
} from "chart.js"
import { Bar, Pie, Line, Doughnut } from "react-chartjs-2"

// Actualizar el registro de Chart.js para incluir los nuevos componentes incluyendo Filler
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  LineElement,
  PointElement,
  Filler,
)

declare global {
  interface Window {
    XLSX: any
  }
}

interface Spool {
  name: string
  materials: { 
    material: string
    quantity: number
    type?: string  // Tipo de material: MATERIAL, SOPORTE, ACCESORIO, CAÑO
  }[]
  priority: number
  status: string
  inches: number
}

interface StockItem {
  material: string
  quantity: number
  arrivalDate?: string
  purchaseOrder?: string  // Número de orden de compra
}

interface AnalysisResults {
  // Análisis inmediato (solo primario y secundario)
  immediateAnalysis: {
    canProduce: any[]
    cannotProduce: any[]
    updatedStockPrimary: StockItem[]
    updatedStockSecondary: StockItem[]
  }
  // Análisis proyectado (todos los almacenes)
  projectedAnalysis: {
    canProduce: any[]
    cannotProduce: any[]
    updatedStock: StockItem[]
    updatedStockSecondary: StockItem[]
    updatedStockTertiary: StockItem[]
    updatedStockQuaternary: StockItem[]
    updatedStockQuinary: StockItem[]
    updatedStockSenary: StockItem[]
    updatedStockSeptenary: StockItem[]
  }
}

// Tipos de materiales válidos
const VALID_MATERIAL_TYPES = ["MATERIAL", "SOPORTE", "ACCESORIO", "CAÑO"]

// Función helper para detectar si un material es un soporte
const isSupportMaterial = (materialData: { material: string; type?: string } | { material?: string; type?: string }): boolean => {
  // 1. Si tiene tipo definido, usarlo (método preferido)
  if (materialData.type) {
    return materialData.type.toUpperCase() === "SOPORTE"
  }
  
  // 2. Fallback: usar lógica antigua para retrocompatibilidad
  // Si el nombre del material contiene "-", considerarlo soporte
  return materialData.material?.includes("-") || false
}

export default function ManufacturingManagement() {
  const [activeSection, setActiveSection] = useState("supports")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [spools, setSpools] = useState<Spool[]>([])
  const [stock, setStock] = useState<StockItem[]>([])
  const [stockSecondary, setStockSecondary] = useState<StockItem[]>([])
  const [stockTertiary, setStockTertiary] = useState<StockItem[]>([])
  const [stockQuaternary, setStockQuaternary] = useState<StockItem[]>([])
  const [stockQuinary, setStockQuinary] = useState<StockItem[]>([])
  const [stockSenary, setStockSenary] = useState<StockItem[]>([])
  const [stockSeptenary, setStockSeptenary] = useState<StockItem[]>([])
  const [analysisResults, setAnalysisResults] = useState<AnalysisResults | null>(null)
  const [statusMessage, setStatusMessage] = useState<{ message: string; type: "success" | "error" } | null>(null)

  // Estados para filtros y colapso de tablas
  const [fabricableFilter, setFabricableFilter] = useState("")
  const [nonFabricableFilter, setNonFabricableFilter] = useState("")
  const [showFabricableTable, setShowFabricableTable] = useState(true)
  const [showNonFabricableTable, setShowNonFabricableTable] = useState(true)

  const supportFileRef = useRef<HTMLInputElement>(null)
  const stockFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Cargar XLSX dinámicamente
    const script = document.createElement("script")
    script.src = "https://unpkg.com/xlsx/dist/xlsx.full.min.js"
    document.head.appendChild(script)

    return () => {
      document.head.removeChild(script)
    }
  }, [])

  // Aplicar dark mode al documento
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [darkMode])

  const showStatusMessage = (message: string, type: "success" | "error") => {
    setStatusMessage({ message, type })
    setTimeout(() => setStatusMessage(null), 5000)
  }

  const processSpoolsData = (content: string) => {
    const lines = content.split("\n")
    const spoolMap = new Map()

    for (let line of lines) {
      line = line.trim()
      if (line === "") continue

      const parts = line.split(";")
      const [name, material, quantity, priority, status, inches, type] = parts
      
      if (!spoolMap.has(name)) {
        spoolMap.set(name, {
          name,
          materials: [],
          priority: Number.parseInt(priority),
          status: status || "ACTUALIZADO",
          inches: Number.parseFloat(inches.replace(",", ".")) || 0,
        })
      }
      const spool = spoolMap.get(name)
      
      // Agregar material con tipo opcional (retrocompatible)
      const materialData: any = {
        material,
        quantity: Number.parseFloat(quantity.replace(",", ".")),
      }
      
      // Si hay tipo y es válido, agregarlo
      if (type && type.trim()) {
        const normalizedType = type.trim().toUpperCase()
        if (VALID_MATERIAL_TYPES.includes(normalizedType)) {
          materialData.type = normalizedType
        }
      }
      
      spool.materials.push(materialData)
    }

    setSpools(
      Array.from(spoolMap.values()).sort((a, b) => {
        // 1. Ordenar por prioridad (menor a mayor)
        if (a.priority !== b.priority) {
          return a.priority - b.priority
        }

        // 2. Si la prioridad es igual, ordenar por pulgadas (mayor a menor)
        if (a.inches !== b.inches) {
          return b.inches - a.inches
        }

        // 3. Si prioridad y pulgadas son iguales, ordenar por nombre alfabéticamente (A-Z)
        return a.name.localeCompare(b.name)
      }),
    )
  }

  const loadSupports = () => {
    const file = supportFileRef.current?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      processSpoolsData(content)
      showStatusMessage("Spooles cargados correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadSupportsBulk = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processSpoolsData(content)
    showStatusMessage("Spooles cargados correctamente.", "success")
  }

  const deleteSupport = (index: number) => {
    if (confirm("¿Está seguro de que desea eliminar este spool?")) {
      const newSpools = [...spools]
      newSpools.splice(index, 1)
      setSpools(newSpools)
      showStatusMessage("Spool eliminado correctamente.", "success")
    }
  }

  const deleteAllSupports = () => {
    if (confirm("¿Está seguro de que desea eliminar todos los spooles?")) {
      setSpools([])
      showStatusMessage("Todos los spooles han sido eliminados.", "success")
    }
  }

  const processStockData = (content: string, warehouseType: string) => {
    const lines = content.split("\n")
    const warehouse = lines
      .filter((line) => line.trim() !== "")
      .map((line) => {
        const [material, quantity] = line.split(";")
        return {
          material,
          quantity: Number.parseFloat(quantity.replace(",", ".")),
        }
      })

    switch (warehouseType) {
      case "primary":
        setStock(warehouse)
        break
      case "secondary":
        setStockSecondary(warehouse)
        break
    }
  }

  const processWarehouseData = (content: string, warehouseType: string) => {
    const lines = content.split("\n")
    const warehouse = lines
      .filter((line) => line.trim() !== "")
      .map((line) => {
        const parts = line.split(";")
        const [material, quantity, arrivalDate, purchaseOrder] = parts
        const dateParts = arrivalDate ? arrivalDate.split("/") : []
        const formattedDate = dateParts.length === 3 ? `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}` : ""
        
        return {
          material,
          quantity: Number.parseFloat(quantity.replace(",", ".")),
          arrivalDate: formattedDate,
          purchaseOrder: purchaseOrder?.trim() || "",  // Orden de compra opcional
        }
      })

    switch (warehouseType) {
      case "tertiary":
        setStockTertiary(warehouse)
        break
      case "quaternary":
        setStockQuaternary(warehouse)
        break
      case "quinary":
        setStockQuinary(warehouse)
        break
      case "senary":
        setStockSenary(warehouse)
        break
      case "septenary":
        setStockSeptenary(warehouse)
        break
    }
  }

  // Funciones para almacén secundario
  const loadStockSecondary = () => {
    const file = (document.getElementById("stockFileSecondary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      processStockData(content, "secondary")
      showStatusMessage("Stock secundario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkSecondary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processStockData(content, "secondary")
    showStatusMessage("Stock secundario cargado correctamente.", "success")
  }

  // Funciones para almacén terciario
  const loadStockTertiary = () => {
    const file = (document.getElementById("stockFileTertiary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      processWarehouseData(content, "tertiary")
      showStatusMessage("Stock terciario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkTertiary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processWarehouseData(content, "tertiary")
    showStatusMessage("Stock terciario cargado correctamente.", "success")
  }

  // Funciones para almacén cuaternario
  const loadStockQuaternary = () => {
    const file = (document.getElementById("stockFileQuaternary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      processWarehouseData(e.target?.result as string, "quaternary")
      showStatusMessage("Stock cuaternario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkQuaternary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processWarehouseData(content, "quaternary")
    showStatusMessage("Stock cuaternario cargado correctamente.", "success")
  }

  // Funciones para almacén quinario
  const loadStockQuinary = () => {
    const file = (document.getElementById("stockFileQuinary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      processWarehouseData(e.target?.result as string, "quinary")
      showStatusMessage("Stock quinario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkQuinary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processWarehouseData(content, "quinary")
    showStatusMessage("Stock quinario cargado correctamente.", "success")
  }

  // Funciones para almacén senario
  const loadStockSenary = () => {
    const file = (document.getElementById("stockFileSenary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      processWarehouseData(e.target?.result as string, "senary")
      showStatusMessage("Stock senario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkSenary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processWarehouseData(content, "senary")
    showStatusMessage("Stock senario cargado correctamente.", "success")
  }

  // Funciones para almacén septenario
  const loadStockSeptenary = () => {
    const file = (document.getElementById("stockFileSeptenary") as HTMLInputElement)?.files?.[0]
    if (!file) {
      showStatusMessage("Por favor, seleccione un archivo CSV.", "error")
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      processWarehouseData(e.target?.result as string, "septenary")
      showStatusMessage("Stock septenario cargado correctamente.", "success")
    }
    reader.readAsText(file)
  }

  const loadStockBulkSeptenary = (content: string) => {
    if (!content.trim()) {
      showStatusMessage("Por favor, ingrese datos en el área de texto.", "error")
      return
    }
    processWarehouseData(content, "septenary")
    showStatusMessage("Stock septenario cargado correctamente.", "success")
  }

  const analyzeProduction = () => {
    // PRIMER ANÁLISIS: Solo almacenes primario y secundario (INMEDIATO)
    const immediateCanProduce: any[] = []
    const immediateCannotProduce: any[] = []
    const updatedStockPrimary = JSON.parse(JSON.stringify(stock))
    const updatedStockSecondary = JSON.parse(JSON.stringify(stockSecondary))

    // Ordenar soportes por prioridad para análisis inmediato
    const sortedSpools = [...spools].sort((a, b) => a.priority - b.priority)
    const spoolsByPriority = sortedSpools.reduce((acc: any, spool) => {
      if (!acc[spool.priority]) {
        acc[spool.priority] = []
      }
      acc[spool.priority].push(spool)
      return acc
    }, {})

    // Almacenar los faltantes de cada spool para el segundo análisis
    const spoolMissingMaterials = new Map()

    // Procesar cada prioridad para análisis inmediato
    for (const priority in spoolsByPriority) {
      const prioritySpools = spoolsByPriority[priority]

      // Paso 1: Procesar solo los ACTUALIZADOS que se pueden fabricar completamente
      const [processed, remaining] = processPriorityFirstPassImmediate(
        prioritySpools.filter((s: Spool) => s.status === "ACTUALIZADO"),
        updatedStockPrimary,
        updatedStockSecondary,
      )
      immediateCanProduce.push(...processed)

      // Paso 2: Procesar el resto (incluyendo HOLDs y los que no se pudieron fabricar)
      // MODIFICACIÓN: Ahora también descontamos materiales y guardamos faltantes
      processPrioritySecondPassImmediateModified(
        [...remaining, ...prioritySpools.filter((s: Spool) => s.status === "HOLD")],
        updatedStockPrimary,
        updatedStockSecondary,
        immediateCannotProduce,
        spoolMissingMaterials,
      )
    }

    // SEGUNDO ANÁLISIS: Todos los almacenes (PROYECTADO)
    const projectedCanProduce: any[] = []
    const projectedCannotProduce: any[] = []

    // Restaurar stocks originales y aplicar descuentos del primer análisis
    const finalUpdatedStock = JSON.parse(JSON.stringify(stock))
    const finalUpdatedStockSecondary = JSON.parse(JSON.stringify(stockSecondary))
    const finalUpdatedStockTertiary = JSON.parse(JSON.stringify(stockTertiary))
    const finalUpdatedStockQuaternary = JSON.parse(JSON.stringify(stockQuaternary))
    const finalUpdatedStockQuinary = JSON.parse(JSON.stringify(stockQuinary))
    const finalUpdatedStockSenary = JSON.parse(JSON.stringify(stockSenary))
    const finalUpdatedStockSeptenary = JSON.parse(JSON.stringify(stockSeptenary))

    // Aplicar descuentos del primer análisis (fabricables + no fabricables)
    const allProcessedInFirstAnalysis = [...immediateCanProduce]

    // Agregar también los spooles no fabricables que consumieron materiales
    spoolMissingMaterials.forEach((missingData, spoolName) => {
      if (missingData.materialDetails) {
        allProcessedInFirstAnalysis.push({
          name: spoolName,
          materials: missingData.materialDetails,
        })
      }
    })

    // Descontar materiales utilizados en el primer análisis
    allProcessedInFirstAnalysis.forEach((processedSpool) => {
      processedSpool.materials.forEach((materialUsage: any) => {
        materialUsage.sources.forEach((source: any) => {
          if (source.warehouse === "Principal") {
            const stockItem = finalUpdatedStock.find((s) => s.material === materialUsage.material)
            if (stockItem) {
              stockItem.quantity = Number.parseFloat((stockItem.quantity - source.quantity).toFixed(2))
            }
          } else if (source.warehouse === "Secundario") {
            const stockItem = finalUpdatedStockSecondary.find((s) => s.material === materialUsage.material)
            if (stockItem) {
              stockItem.quantity = Number.parseFloat((stockItem.quantity - source.quantity).toFixed(2))
            }
          }
        })
      })
    })

    // Solo procesar los spooles que NO se pudieron fabricar en el análisis inmediato
    // Y excluir los que fueron marcados como "MATERIAL OK, FALTA SOPORTE" en el primer análisis
    const immediateNonFabricableWithSupportIssue = new Set(
      immediateCannotProduce.filter((item) => item.status === "MATERIAL OK, FALTA SOPORTE").map((item) => item.name),
    )

    const spoolsForProjectedAnalysis = spools.filter(
      (spool) =>
        !immediateCanProduce.some((immediate) => immediate.name === spool.name) &&
        !immediateNonFabricableWithSupportIssue.has(spool.name),
    )

    // MODIFICACIÓN: Crear spooles modificados solo con los materiales faltantes
    const modifiedSpoolsForProjected = spoolsForProjectedAnalysis.map((spool) => {
      const missingData = spoolMissingMaterials.get(spool.name)
      if (missingData && missingData.missingMaterials.length > 0) {
        // Solo incluir los materiales que faltaron en el primer análisis
        return {
          ...spool,
          materials: missingData.missingMaterials.map((missing: any) => ({
            material: missing.material,
            quantity: Number.parseFloat(missing.quantity),
          })),
        }
      }
      return spool
    })

    const sortedSpoolsProjected = [...modifiedSpoolsForProjected].sort((a, b) => a.priority - b.priority)
    const spoolsByPriorityProjected = sortedSpoolsProjected.reduce((acc: any, spool) => {
      if (!acc[spool.priority]) {
        acc[spool.priority] = []
      }
      acc[spool.priority].push(spool)
      return acc
    }, {})

    // Procesar cada prioridad para análisis proyectado
    for (const priority in spoolsByPriorityProjected) {
      const prioritySpools = spoolsByPriorityProjected[priority]

      // Paso 1: Procesar solo los ACTUALIZADOS que se pueden fabricar completamente
      const [processed, remaining] = processPriorityFirstPass(
        prioritySpools.filter((s: Spool) => s.status === "ACTUALIZADO"),
        finalUpdatedStock,
        finalUpdatedStockSecondary,
        finalUpdatedStockTertiary,
        finalUpdatedStockQuaternary,
        finalUpdatedStockQuinary,
        finalUpdatedStockSenary,
        finalUpdatedStockSeptenary,
      )
      projectedCanProduce.push(...processed)

      // Paso 2: Procesar el resto (incluyendo HOLDs y los que no se pudieron fabricar)
      processPrioritySecondPass(
        [...remaining, ...prioritySpools.filter((s: Spool) => s.status === "HOLD")],
        finalUpdatedStock,
        finalUpdatedStockSecondary,
        finalUpdatedStockTertiary,
        finalUpdatedStockQuaternary,
        finalUpdatedStockQuinary,
        finalUpdatedStockSenary,
        finalUpdatedStockSeptenary,
        projectedCannotProduce,
      )
    }

    setAnalysisResults({
      immediateAnalysis: {
        canProduce: immediateCanProduce,
        cannotProduce: immediateCannotProduce,
        updatedStockPrimary,
        updatedStockSecondary,
      },
      projectedAnalysis: {
        canProduce: projectedCanProduce,
        cannotProduce: projectedCannotProduce,
        updatedStock: finalUpdatedStock,
        updatedStockSecondary: finalUpdatedStockSecondary,
        updatedStockTertiary: finalUpdatedStockTertiary,
        updatedStockQuaternary: finalUpdatedStockQuaternary,
        updatedStockQuinary: finalUpdatedStockQuinary,
        updatedStockSenary: finalUpdatedStockSenary,
        updatedStockSeptenary: finalUpdatedStockSeptenary,
      },
    })
  }

  const processPriorityFirstPassImmediate = (
    spools: Spool[],
    stockPrimary: StockItem[],
    stockSecondary: StockItem[],
  ) => {
    const canProduce: any[] = []
    const remaining: Spool[] = []

    for (const spool of spools) {
      // Hacer una simulación para ver si se puede fabricar completo
      const tempStockPrimary = JSON.parse(JSON.stringify(stockPrimary))
      const tempStockSecondary = JSON.parse(JSON.stringify(stockSecondary))
      const tempCannot: any[] = []

      const result = processSupportMaterialsImmediate(spool, tempStockPrimary, tempStockSecondary, tempCannot)

      if (result.canProduce) {
        // Si se puede fabricar, procesar con los stocks reales
        const realResult = processSupportMaterialsImmediate(spool, stockPrimary, stockSecondary, tempCannot)
        canProduce.push({
          name: spool.name,
          priority: spool.priority,
          status: spool.status,
          inches: spool.inches,
          warehouseUsed: realResult.warehouseUsed,
          productionDate: "Inmediata",
          materials: realResult.materialDetails,
        })
      } else {
        remaining.push(spool)
      }
    }

    return [canProduce, remaining]
  }

  const processPrioritySecondPassImmediate = (
    spools: Spool[],
    stockPrimary: StockItem[],
    stockSecondary: StockItem[],
    cannotProduce: any[],
  ) => {
    for (const spool of spools) {
      const result = processSupportMaterialsImmediate(spool, stockPrimary, stockSecondary, cannotProduce)

      // Si el spool está en HOLD, agregarlo SIEMPRE a cannotProduce
      if (spool.status === "HOLD") {
        if (result.missingMaterials.length > 0) {
          result.missingMaterials.forEach((missingMaterial: any) => {
            cannotProduce.push({
              name: spool.name,
              material: missingMaterial.material,
              quantity: missingMaterial.quantity,
              status: spool.status,
            })
          })
        } else {
          cannotProduce.push({
            name: spool.name,
            material: "N/A",
            quantity: "N/A",
            status: spool.status,
          })
        }
      } else if (!result.canProduce) {
        if (result.missingMaterials.length > 0) {
          const allMaterialsAreSupports = result.missingMaterials.every((mat) => isSupportMaterial(mat))

          if (allMaterialsAreSupports) {
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: "MATERIAL OK, FALTA SOPORTE",
              })
            })
          } else {
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: spool.status,
              })
            })
          }
        }
      }
    }
  }

  const processSupportMaterialsImmediate = (
    spool: Spool,
    updatedStockPrimary: StockItem[],
    updatedStockSecondary: StockItem[],
    cannotProduce: any[],
  ) => {
    let canProduceSupport = true
    const missingMaterials: any[] = []
    const materialDetails: any[] = []
    let warehouseUsed = ""

    for (const material of spool.materials) {
      let remainingQuantity = material.quantity
      const sources: any[] = []
      const materialWarehouses: string[] = []

      // Buscar en almacenes primario y secundario solamente
      const stockSources = [
        { warehouse: "Principal", stock: updatedStockPrimary, hasDate: false },
        { warehouse: "Secundario", stock: updatedStockSecondary, hasDate: false },
      ]

      for (const source of stockSources) {
        const stockItem = source.stock.find((s) => s.material === material.material)
        if (stockItem && stockItem.quantity > 0) {
          const used = Math.min(stockItem.quantity, remainingQuantity)
          stockItem.quantity = Number.parseFloat((stockItem.quantity - used).toFixed(2))
          remainingQuantity -= used
          sources.push({ warehouse: source.warehouse, quantity: used })

          if (used > 0) {
            materialWarehouses.push(source.warehouse)
          }

          if (remainingQuantity === 0) break
        }
      }

      if (remainingQuantity > 0) {
        canProduceSupport = false
        missingMaterials.push({
          material: material.material,
          quantity: remainingQuantity.toFixed(2),
          type: material.type, // Incluir tipo para detección de soportes
        })
      }

      materialDetails.push({
        material: material.material,
        required: material.quantity,
        sources: sources,
        missing: remainingQuantity,
      })

      if (materialWarehouses.length > 0) {
        warehouseUsed = materialWarehouses.join(" + ")
      }
    }

    const finalCanProduce = canProduceSupport && spool.status === "ACTUALIZADO"

    return {
      canProduce: finalCanProduce,
      missingMaterials,
      warehouseUsed,
      productionDate: "Inmediata",
      materialDetails,
    }
  }

  const processPriorityFirstPass = (
    spools: Spool[],
    stock: StockItem[],
    stockSec: StockItem[],
    stockTer: StockItem[],
    stockQuat: StockItem[],
    stockQuin: StockItem[],
    stockSen: StockItem[],
    stockSept: StockItem[],
  ) => {
    const canProduce: any[] = []
    const remaining: Spool[] = []

    for (const spool of spools) {
      // Hacer una simulación para ver si se puede fabricar completo
      const tempStock = JSON.parse(JSON.stringify(stock))
      const tempStockSec = JSON.parse(JSON.stringify(stockSec))
      const tempStockTer = JSON.parse(JSON.stringify(stockTer))
      const tempStockQuat = JSON.parse(JSON.stringify(stockQuat))
      const tempStockQuin = JSON.parse(JSON.stringify(stockQuin))
      const tempStockSen = JSON.parse(JSON.stringify(stockSen))
      const tempStockSept = JSON.parse(JSON.stringify(stockSept))
      const tempCannot: any[] = []

      const result = processSupportMaterials(
        spool,
        tempStock,
        tempStockSec,
        tempStockTer,
        tempStockQuat,
        tempStockQuin,
        tempStockSen,
        tempStockSept,
        tempCannot,
      )

      if (result.canProduce) {
        // Si se puede fabricar, procesar con los stocks reales
        const realResult = processSupportMaterials(
          spool,
          stock,
          stockSec,
          stockTer,
          stockQuat,
          stockQuin,
          stockSen,
          stockSept,
          tempCannot,
        )
        canProduce.push({
          name: spool.name,
          priority: spool.priority,
          status: spool.status,
          inches: spool.inches,
          warehouseUsed: realResult.warehouseUsed,
          productionDate: realResult.productionDate,
          materials: realResult.materialDetails,
        })
      } else {
        remaining.push(spool)
      }
    }

    return [canProduce, remaining]
  }

  const processPrioritySecondPass = (
    spools: Spool[],
    stock: StockItem[],
    stockSec: StockItem[],
    stockTer: StockItem[],
    stockQuat: StockItem[],
    stockQuin: StockItem[],
    stockSen: StockItem[],
    stockSept: StockItem[],
    cannotProduce: any[],
  ) => {
    for (const spool of spools) {
      const result = processSupportMaterials(
        spool,
        stock,
        stockSec,
        stockTer,
        stockQuat,
        stockQuin,
        stockSen,
        stockSept,
        cannotProduce,
      )

      // Si el spool está en HOLD, agregarlo SIEMPRE a cannotProduce
      if (spool.status === "HOLD") {
        // Si tiene materiales faltantes, mostrarlos
        if (result.missingMaterials.length > 0) {
          result.missingMaterials.forEach((missingMaterial: any) => {
            cannotProduce.push({
              name: spool.name,
              material: missingMaterial.material,
              quantity: missingMaterial.quantity,
              status: spool.status,
            })
          })
        } else {
          // Si no tiene materiales faltantes, mostrar N/A
          cannotProduce.push({
            name: spool.name,
            material: "N/A",
            quantity: "N/A",
            status: spool.status,
          })
        }
      } else if (!result.canProduce) {
        // Solo procesar materiales faltantes si NO es HOLD
        // CORRECCIÓN: Solo reportar los materiales que realmente faltan
        if (result.missingMaterials.length > 0) {
          // Verificar si TODOS los materiales faltantes contienen "-" (soporte)
          // o si AL MENOS UNO no contiene "-" (material)
          const allMaterialsAreSupports = result.missingMaterials.every((mat) => isSupportMaterial(mat))

          if (allMaterialsAreSupports) {
            // Todos los materiales faltantes son soportes (contienen "-")
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: "MATERIAL OK, FALTA SOPORTE",
              })
            })
          } else {
            // Al menos un material faltante es material real (no contiene "-")
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: spool.status,
              })
            })
          }
        }
      }
    }
  }

  const processSupportMaterials = (
    spool: Spool,
    updatedStock: StockItem[],
    updatedStockSecondary: StockItem[],
    updatedStockTertiary: StockItem[],
    updatedStockQuaternary: StockItem[],
    updatedStockQuinary: StockItem[],
    updatedStockSenary: StockItem[],
    updatedStockSeptenary: StockItem[],
    cannotProduce: any[],
  ) => {
    let canProduceSupport = true
    const missingMaterials: any[] = []
    let productionDate: Date | null = null
    const materialDetails: any[] = []
    let warehouseUsed = ""

    // Filtrar materiales: en el análisis proyectado, excluir soportes
    const filteredMaterials = spool.materials.filter((material) => !isSupportMaterial(material))

    for (const material of filteredMaterials) {
      let remainingQuantity = material.quantity
      const sources: any[] = []
      const materialWarehouses: string[] = []

      // Buscar en los almacenes en orden de prioridad
      const stockSources = [
        { warehouse: "Principal", stock: updatedStock, hasDate: false },
        { warehouse: "Secundario", stock: updatedStockSecondary, hasDate: false },
        { warehouse: "Terciario", stock: updatedStockTertiary, hasDate: true },
        { warehouse: "Cuaternario", stock: updatedStockQuaternary, hasDate: true },
        { warehouse: "Quinario", stock: updatedStockQuinary, hasDate: true },
        { warehouse: "Senario", stock: updatedStockSenary, hasDate: true },
        { warehouse: "Septenario", stock: updatedStockSeptenary, hasDate: true },
      ]

      for (const source of stockSources) {
        const stockItem = source.stock.find((s) => s.material === material.material)
        if (stockItem && stockItem.quantity > 0) {
          const used = Math.min(stockItem.quantity, remainingQuantity)
          stockItem.quantity = Number.parseFloat((stockItem.quantity - used).toFixed(2))
          remainingQuantity -= used
          
          // Incluir orden de compra si existe
          const sourceInfo: any = { 
            warehouse: source.warehouse, 
            quantity: used 
          }
          if (stockItem.purchaseOrder) {
            sourceInfo.purchaseOrder = stockItem.purchaseOrder
          }
          sources.push(sourceInfo)

          // Registrar fecha más reciente si es un almacén con fecha
          if (source.hasDate && stockItem.arrivalDate) {
            const arrivalDate = new Date(stockItem.arrivalDate)
            if (!productionDate || arrivalDate > productionDate) {
              productionDate = arrivalDate
            }
          }

          if (used > 0) {
            materialWarehouses.push(source.warehouse)
          }

          if (remainingQuantity === 0) break
        }
      }

      // CORRECCIÓN: Solo agregar a missingMaterials si realmente falta material
      if (remainingQuantity > 0) {
        canProduceSupport = false
        missingMaterials.push({
          material: material.material,
          quantity: remainingQuantity.toFixed(2),
          type: material.type, // Incluir tipo para detección de soportes
        })
      }

      materialDetails.push({
        material: material.material,
        required: material.quantity,
        sources: sources,
        missing: remainingQuantity,
      })

      if (materialWarehouses.length > 0) {
        warehouseUsed = materialWarehouses.join(" + ")
      }
    }

    // Determinar resultado final
    const finalCanProduce = canProduceSupport && spool.status === "ACTUALIZADO"

    // NUEVO: Manejo especial para spooles con solo materiales faltantes que son soportes
    let finalProductionDate = productionDate ? productionDate.toISOString().split("T")[0] : "Inmediata"

    // Si el spool no se puede producir pero solo faltan soportes
    if (!canProduceSupport && spool.status === "ACTUALIZADO") {
      const allMissingAreSupports = missingMaterials.every((mat) => isSupportMaterial(mat))

      if (allMissingAreSupports && missingMaterials.length > 0) {
        // Buscar la fecha más tardía de los materiales utilizados para este spool
        let latestDate: Date | null = null

        for (const material of filteredMaterials) {
          const stockSources = [
            { warehouse: "Principal", stock: updatedStock, hasDate: false },
            { warehouse: "Secundario", stock: updatedStockSecondary, hasDate: false },
            { warehouse: "Terciario", stock: updatedStockTertiary, hasDate: true },
            { warehouse: "Cuaternario", stock: updatedStockQuaternary, hasDate: true },
            { warehouse: "Quinario", stock: updatedStockQuinary, hasDate: true },
            { warehouse: "Senario", stock: updatedStockSenary, hasDate: true },
            { warehouse: "Septenario", stock: updatedStockSeptenary, hasDate: true },
          ]

          for (const source of stockSources) {
            const stockItem = source.stock.find((s) => s.material === material.material)
            if (stockItem && source.hasDate && stockItem.arrivalDate) {
              const arrivalDate = new Date(stockItem.arrivalDate)
              if (!latestDate || arrivalDate > latestDate) {
                latestDate = arrivalDate
              }
            }
          }
        }

        // Si encontramos una fecha, usarla como fecha de producción
        if (latestDate) {
          finalProductionDate = latestDate.toISOString().split("T")[0]
        }
      }
    }

    return {
      canProduce: finalCanProduce,
      missingMaterials,
      warehouseUsed,
      productionDate: finalProductionDate,
      materialDetails,
    }
  }

  const processPrioritySecondPassImmediateModified = (
    spools: Spool[],
    stockPrimary: StockItem[],
    stockSecondary: StockItem[],
    cannotProduce: any[],
    spoolMissingMaterials: Map<string, any>,
  ) => {
    for (const spool of spools) {
      const result = processSupportMaterialsImmediateModified(spool, stockPrimary, stockSecondary, cannotProduce)

      // Guardar los faltantes para el segundo análisis
      spoolMissingMaterials.set(spool.name, {
        missingMaterials: result.missingMaterials,
        materialDetails: result.materialDetails,
      })

      // Si el spool está en HOLD, agregarlo SIEMPRE a cannotProduce
      if (spool.status === "HOLD") {
        if (result.missingMaterials.length > 0) {
          result.missingMaterials.forEach((missingMaterial: any) => {
            cannotProduce.push({
              name: spool.name,
              material: missingMaterial.material,
              quantity: missingMaterial.quantity,
              status: spool.status,
            })
          })
        } else {
          cannotProduce.push({
            name: spool.name,
            material: "N/A",
            quantity: "N/A",
            status: spool.status,
          })
        }
      } else if (!result.canProduce) {
        if (result.missingMaterials.length > 0) {
          const allMaterialsAreSupports = result.missingMaterials.every((mat) => isSupportMaterial(mat))

          if (allMaterialsAreSupports) {
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: "MATERIAL OK, FALTA SOPORTE",
              })
            })
          } else {
            result.missingMaterials.forEach((missingMaterial: any) => {
              cannotProduce.push({
                name: spool.name,
                material: missingMaterial.material,
                quantity: missingMaterial.quantity,
                type: missingMaterial.type,
                status: spool.status,
              })
            })
          }
        }
      }
    }
  }

  const processSupportMaterialsImmediateModified = (
    spool: Spool,
    updatedStockPrimary: StockItem[],
    updatedStockSecondary: StockItem[],
    cannotProduce: any[],
  ) => {
    let canProduceSupport = true
    const missingMaterials: any[] = []
    const materialDetails: any[] = []
    let warehouseUsed = ""

    for (const material of spool.materials) {
      let remainingQuantity = material.quantity
      const sources: any[] = []
      const materialWarehouses: string[] = []

      // Buscar en almacenes primario y secundario solamente
      const stockSources = [
        { warehouse: "Principal", stock: updatedStockPrimary, hasDate: false },
        { warehouse: "Secundario", stock: updatedStockSecondary, hasDate: false },
      ]

      for (const source of stockSources) {
        const stockItem = source.stock.find((s) => s.material === material.material)
        if (stockItem && stockItem.quantity > 0) {
          const used = Math.min(stockItem.quantity, remainingQuantity)
          // SIEMPRE descontar del stock, independientemente de si se puede fabricar o no
          stockItem.quantity = Number.parseFloat((stockItem.quantity - used).toFixed(2))
          remainingQuantity -= used
          sources.push({ warehouse: source.warehouse, quantity: used })

          if (used > 0) {
            materialWarehouses.push(source.warehouse)
          }

          if (remainingQuantity === 0) break
        }
      }

      if (remainingQuantity > 0) {
        canProduceSupport = false
        missingMaterials.push({
          material: material.material,
          quantity: remainingQuantity.toFixed(2),
          type: material.type, // Incluir tipo para detección de soportes
        })
      }

      materialDetails.push({
        material: material.material,
        required: material.quantity,
        sources: sources,
        missing: remainingQuantity,
      })

      if (materialWarehouses.length > 0) {
        warehouseUsed = materialWarehouses.join(" + ")
      }
    }

    const finalCanProduce = canProduceSupport && spool.status === "ACTUALIZADO"

    return {
      canProduce: finalCanProduce,
      missingMaterials,
      warehouseUsed,
      productionDate: "Inmediata",
      materialDetails,
    }
  }

  const restoreApp = () => {
    if (
      confirm("¿Está seguro de que desea restaurar la aplicación a su estado inicial? Esto eliminará todos los datos.")
    ) {
      setSpools([])
      setStock([])
      setStockSecondary([])
      setStockTertiary([])
      setStockQuaternary([])
      setStockQuinary([])
      setStockSenary([])
      setStockSeptenary([])
      setAnalysisResults(null)
      showStatusMessage("Aplicación restaurada correctamente.", "success")
    }
  }

  const calculateChartData = () => {
    if (!analysisResults) return null

    const priorityData: any = {}
    const holdData = { totalInches: 0, actualizadoInches: 0 }

    // Combinar datos de ambos análisis
    const allFabricable = [
      ...analysisResults.immediateAnalysis.canProduce,
      ...analysisResults.projectedAnalysis.canProduce,
    ]

    spools.forEach((spool) => {
      const priority = spool.priority
      if (!priorityData[priority]) {
        priorityData[priority] = {
          canProduceCount: 0,
          canProduceInches: 0,
          cannotProduceCount: 0,
          cannotProduceInches: 0,
        }
      }

      if (allFabricable.some((p) => p.name === spool.name)) {
        priorityData[priority].canProduceCount++
        priorityData[priority].canProduceInches += spool.inches
      } else {
        priorityData[priority].cannotProduceCount++
        priorityData[priority].cannotProduceInches += spool.inches
      }

      if (spool.status === "HOLD") {
        holdData.totalInches += spool.inches
      } else if (spool.status === "ACTUALIZADO") {
        holdData.actualizadoInches += spool.inches
      }
    })

    const priorities = Object.keys(priorityData).sort((a, b) => Number.parseInt(a) - Number.parseInt(b))

    return {
      priorities,
      priorityData,
      holdData,
    }
  }

  const chartData = calculateChartData()

  const calculateProjectionData = () => {
    if (!analysisResults) return null

    const projectionByDay: any = {}

    // Solo usar los spooles proyectados (no los inmediatos)
    analysisResults.projectedAnalysis.canProduce.forEach((spool) => {
      let date: Date
      if (spool.productionDate === "Inmediata") {
        date = new Date()
      } else {
        const [year, month, day] = spool.productionDate.split("-")
        date = new Date(Number.parseInt(year), Number.parseInt(month) - 1, Number.parseInt(day))
      }
      const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

      if (!projectionByDay[dayKey]) {
        projectionByDay[dayKey] = { inches: 0, count: 0 }
      }

      projectionByDay[dayKey].inches += spool.inches
      projectionByDay[dayKey].count += 1
    })

    const sortedDays = Object.keys(projectionByDay).sort()

    return {
      labels: sortedDays.map((day) => {
        const [year, month, dayNum] = day.split("-")
        const date = new Date(Number.parseInt(year), Number.parseInt(month) - 1, Number.parseInt(dayNum))
        return date.toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      }),
      fullDates: sortedDays,
      inches: sortedDays.map((day) => projectionByDay[day].inches),
      count: sortedDays.map((day) => projectionByDay[day].count),
    }
  }

  const projectionData = calculateProjectionData()

  // Función helper para extraer órdenes de compra de un spool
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

  const exportResults = () => {
    if (!analysisResults?.immediateAnalysis?.canProduce && !analysisResults?.projectedAnalysis?.canProduce) {
      alert("No hay resultados para exportar. Por favor, realiza un análisis primero.")
      return
    }

    try {
      const wb = window.XLSX.utils.book_new()

      // 1. Hoja: Spooles fabricables (inmediatos) - Nombre corto
      const immediateFabricableWS = window.XLSX.utils.json_to_sheet(
        analysisResults.immediateAnalysis.canProduce.map((support) => ({
          Nombre: support.name,
          Prioridad: support.priority,
          Estado: support.status,
          Pulgadas: support.inches,
          "Almacén Utilizado": support.warehouseUsed,
          "Fecha de Fabricación": support.productionDate,
        })),
      )
      window.XLSX.utils.book_append_sheet(wb, immediateFabricableWS, "Fabricables")

      // 2. Hoja: Spooles no fabricables (inmediatos) - Nombre corto
      const immediateNonFabricableWS = window.XLSX.utils.json_to_sheet(
        analysisResults.immediateAnalysis.cannotProduce.map((support) => ({
          Soporte: support.name,
          "Material Faltante": support.material,
          "Cantidad Faltante": support.quantity,
          Pulgadas: spools.find((s) => s.name === support.name)?.inches || 0,
          Estado: support.status,
        })),
      )
      window.XLSX.utils.book_append_sheet(wb, immediateNonFabricableWS, "No Fabricables")

      // 3. Hoja: Stock actualizado (después del análisis inmediato) - Nombre corto
      const immediateUpdatedStockWS = window.XLSX.utils.json_to_sheet([
        ...analysisResults.immediateAnalysis.updatedStockPrimary.map((item) => ({
          Material: item.material,
          "Cantidad Restante": item.quantity,
          Almacén: "Principal",
        })),
        ...analysisResults.immediateAnalysis.updatedStockSecondary.map((item) => ({
          Material: item.material,
          "Cantidad Restante": item.quantity,
          Almacén: "Secundario",
        })),
      ])
      window.XLSX.utils.book_append_sheet(wb, immediateUpdatedStockWS, "Stock Actualizado")

      // 4. Hoja: Spooles fabricables proyectados - Nombre corto
      const projectedFabricableWS = window.XLSX.utils.json_to_sheet(
        analysisResults.projectedAnalysis.canProduce.map((support) => ({
          Nombre: support.name,
          Prioridad: support.priority,
          Estado: support.status,
          Pulgadas: support.inches,
          "Almacén Utilizado": support.warehouseUsed,
          "Fecha de Fabricación": support.productionDate,
          "Órdenes de Compra": extractPurchaseOrders(support),
        })),
      )
      window.XLSX.utils.book_append_sheet(wb, projectedFabricableWS, "Fabricables Proyectados")

      // 5. Hoja: Spooles no fabricables (proyectados) - Nombre corto
      const projectedNonFabricableWS = window.XLSX.utils.json_to_sheet(
        analysisResults.projectedAnalysis.cannotProduce.map((support) => ({
          Soporte: support.name,
          "Material Faltante": support.material,
          "Cantidad Faltante": support.quantity,
          Pulgadas: spools.find((s) => s.name === support.name)?.inches || 0,
          Estado: support.status,
        })),
      )
      window.XLSX.utils.book_append_sheet(wb, projectedNonFabricableWS, "No Fabricables Proyectados")

      // 6. Hoja: Materiales por Soporte (combinando ambos análisis) - Nombre corto
      const allFabricableSupports = [
        ...analysisResults.immediateAnalysis.canProduce,
        ...analysisResults.projectedAnalysis.canProduce,
      ]
      const materialUsageData: any[] = []
      allFabricableSupports.forEach((support) => {
        support.materials.forEach((material: any) => {
          const principal = material.sources.find((s: any) => s.warehouse === "Principal")?.quantity || 0
          const secundario = material.sources.find((s: any) => s.warehouse === "Secundario")?.quantity || 0
          const terciario = material.sources.find((s: any) => s.warehouse === "Terciario")?.quantity || 0
          const cuaternario = material.sources.find((s: any) => s.warehouse === "Cuaternario")?.quantity || 0
          const quinario = material.sources.find((s: any) => s.warehouse === "Quinario")?.quantity || 0
          const senario = material.sources.find((s: any) => s.warehouse === "Senario")?.quantity || 0
          const septenario = material.sources.find((s: any) => s.warehouse === "Septenario")?.quantity || 0

          // Recopilar órdenes de compra de todos los almacenes proyectados
          const purchaseOrders = material.sources
            .filter((s: any) => s.purchaseOrder)
            .map((s: any) => `${s.warehouse}: ${s.purchaseOrder}`)
            .join("; ")

          materialUsageData.push({
            Soporte: support.name,
            Material: material.material,
            "Cantidad Necesaria": material.required,
            Pulgadas: support.inches,
            Principal: principal,
            Secundario: secundario,
            Terciario: terciario,
            Cuaternario: cuaternario,
            Quinario: quinario,
            Senario: senario,
            Septenario: septenario,
            "Órdenes de Compra": purchaseOrders || "N/A",
          })
        })
      })
      const materialUsageWS = window.XLSX.utils.json_to_sheet(materialUsageData)
      window.XLSX.utils.book_append_sheet(wb, materialUsageWS, "Materiales por Soporte")

      // 7. Hoja: Resumen de Estados (combinando ambos análisis) - Nombre corto
      const statusSummaryData: any[] = []

      // MOVER LA DECLARACIÓN DE allFabricableNames AQUÍ, ANTES DE SU USO
      const allFabricableNames = new Set([
        ...analysisResults.immediateAnalysis.canProduce.map((s) => s.name),
        ...analysisResults.projectedAnalysis.canProduce.map((s) => s.name),
      ])

      // Agregar spooles fabricables inmediatos
      analysisResults.immediateAnalysis.canProduce.forEach((support) => {
        statusSummaryData.push({
          Spool: support.name,
          Estado: "FABRICABLE INMEDIATO",
          "Fecha de fabricación": support.productionDate,
          "Órdenes de Compra": "N/A",
        })
      })

      // Agregar spooles fabricables proyectados
      analysisResults.projectedAnalysis.canProduce.forEach((support) => {
        statusSummaryData.push({
          Spool: support.name,
          Estado: "FABRICABLE PROYECTADO",
          "Fecha de fabricación": support.productionDate,
          "Órdenes de Compra": extractPurchaseOrders(support),
        })
      })

      // Crear un mapa para evitar duplicados - los del segundo análisis pisan a los del primero
      const nonFabricableSpools = new Map()

      // Primero agregar los del primer análisis
      analysisResults.immediateAnalysis.cannotProduce.forEach((support) => {
        if (!allFabricableNames.has(support.name)) {
          let estado = "FALTANTE DE MATERIAL"
          const fechaFabricacion = "-"

          const originalSpool = spools.find((s) => s.name === support.name)
          if (originalSpool?.status === "HOLD") {
            estado = "AFECTADO POR ING"
          } else if (support.status === "MATERIAL OK, FALTA SOPORTE") {
            estado = "MATERIAL OK, FALTA SOPORTE"
          }

          nonFabricableSpools.set(support.name, {
            Spool: support.name,
            Estado: estado,
            "Fecha de fabricación": fechaFabricacion,
            "Órdenes de Compra": "N/A",
          })
        }
      })

      // Luego agregar los del segundo análisis (estos pisan a los del primero si existen)
      analysisResults.projectedAnalysis.cannotProduce.forEach((support) => {
        if (!allFabricableNames.has(support.name)) {
          let estado = "FALTANTE DE MATERIAL"
          const fechaFabricacion = "-"

          const originalSpool = spools.find((s) => s.name === support.name)
          if (originalSpool?.status === "HOLD") {
            estado = "AFECTADO POR ING"
          } else if (support.status === "MATERIAL OK, FALTA SOPORTE") {
            estado = "MATERIAL OK, FALTA SOPORTE"
          }

          // Esto pisará el registro anterior si existe
          nonFabricableSpools.set(support.name, {
            Spool: support.name,
            Estado: estado,
            "Fecha de fabricación": fechaFabricacion,
            "Órdenes de Compra": "N/A",
          })
        }
      })

      // Agregar todos los spooles no fabricables únicos al resumen
      nonFabricableSpools.forEach((spoolData) => {
        statusSummaryData.push(spoolData)
      })

      const statusSummaryWS = window.XLSX.utils.json_to_sheet(statusSummaryData)
      window.XLSX.utils.book_append_sheet(wb, statusSummaryWS, "Resumen de Estados")

      // 8. Hoja: Materiales Proyectados con OC - Solo fabricables proyectados
      const materialesProyectadosData: any[] = []
      analysisResults.projectedAnalysis.canProduce.forEach((support) => {
        support.materials?.forEach((material: any) => {
          material.sources?.forEach((source: any) => {
            // Solo incluir si tiene orden de compra (almacenes proyectados)
            if (source.purchaseOrder && source.quantity > 0) {
              materialesProyectadosData.push({
                Material: material.material,
                OC: source.purchaseOrder,
                Cantidad: source.quantity,
              })
            }
          })
        })
      })
      const materialesProyectadosWS = window.XLSX.utils.json_to_sheet(materialesProyectadosData)
      window.XLSX.utils.book_append_sheet(wb, materialesProyectadosWS, "Materiales OC Proyectados")

      window.XLSX.writeFile(wb, "resultados_analisis.xlsx")
      showStatusMessage("Exportación a Excel completada con éxito (8 hojas generadas).", "success")
    } catch (error) {
      console.error("Error al exportar a Excel:", error)
      showStatusMessage("Error al exportar a Excel. Verifica la consola para más detalles.", "error")
    }
  }

  // Calcular métricas de pulgadas
  const calculateInchesMetrics = () => {
    if (!analysisResults) return { immediate: 0, projected: 0, nonFabricable: 0 }

    let immediate = 0
    let projected = 0
    let nonFabricable = 0

    // Pulgadas fabricables inmediatas
    analysisResults.immediateAnalysis.canProduce.forEach((support) => {
      immediate += support.inches
    })

    // Pulgadas fabricables proyectadas
    analysisResults.projectedAnalysis.canProduce.forEach((support) => {
      projected += support.inches
    })

    // Pulgadas no fabricables (spooles que no están en ningún análisis)
    const allFabricableNames = new Set([
      ...analysisResults.immediateAnalysis.canProduce.map((s) => s.name),
      ...analysisResults.projectedAnalysis.canProduce.map((s) => s.name),
    ])

    const processedSpools = new Set()
    analysisResults.projectedAnalysis.cannotProduce.forEach((support) => {
      if (!processedSpools.has(support.name) && !allFabricableNames.has(support.name)) {
        processedSpools.add(support.name)
        const originalSpool = spools.find((s) => s.name === support.name)
        if (originalSpool) {
          nonFabricable += originalSpool.inches
        }
      }
    })

    return {
      immediate: immediate,
      projected: projected,
      nonFabricable: nonFabricable,
    }
  }

  const inchesMetrics = calculateInchesMetrics()

  // Calcular métricas avanzadas para el dashboard
  const calculateAdvancedMetrics = () => {
    if (!analysisResults) return null

    const totalSpools = spools.length
    
    // Contar spooles fabricables (inmediatos + proyectados)
    const immediateCount = analysisResults.immediateAnalysis?.canProduce?.length || 0
    const projectedCount = analysisResults.projectedAnalysis?.canProduce?.length || 0
    const fabricableCount = immediateCount + projectedCount
    
    // Los NO fabricables incluyen TODOS los que no están en canProduce
    // Esto incluye los que tienen "MATERIAL OK, FALTA SOPORTE"
    const nonFabricableCount = totalSpools - fabricableCount
    
    const totalInches = spools.reduce((sum, spool) => sum + spool.inches, 0)
    const fabricableInches = inchesMetrics.immediate + inchesMetrics.projected
    const nonFabricableInches = inchesMetrics.nonFabricable
    
    const efficiency = totalInches > 0 ? (fabricableInches / totalInches) * 100 : 0
    
    // Contar spooles en HOLD
    const holdCount = spools.filter(s => s.status === "HOLD").length
    
    // Calcular materiales críticos (faltantes)
    const criticalMaterials = new Set()
    analysisResults.projectedAnalysis?.cannotProduce?.forEach(item => {
      if (item.material && item.material !== "N/A") {
        criticalMaterials.add(item.material)
      }
    })
    
    return {
      totalSpools,
      fabricableCount,
      immediateCount,
      projectedCount,
      nonFabricableCount,
      efficiency,
      holdCount,
      criticalMaterialsCount: criticalMaterials.size,
      totalInches,
      fabricableInches,
      nonFabricableInches,
    }
  }

  // Calcular top materiales utilizados
  const calculateTopMaterials = () => {
    if (!analysisResults) return null

    const materialUsage = new Map()
    
    const allFabricable = [
      ...analysisResults.immediateAnalysis.canProduce,
      ...analysisResults.projectedAnalysis.canProduce,
    ]
    
    allFabricable.forEach(spool => {
      spool.materials?.forEach((mat: any) => {
        const totalUsed = mat.sources.reduce((sum: number, source: any) => sum + source.quantity, 0)
        if (materialUsage.has(mat.material)) {
          materialUsage.set(mat.material, materialUsage.get(mat.material) + totalUsed)
        } else {
          materialUsage.set(mat.material, totalUsed)
        }
      })
    })
    
    return Array.from(materialUsage.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([material, quantity]) => ({ material, quantity }))
  }

  // Calcular materiales faltantes críticos
  const calculateCriticalMaterials = () => {
    if (!analysisResults) return null

    const missingMaterials = new Map()
    
    analysisResults.projectedAnalysis?.cannotProduce?.forEach(item => {
      if (item.material && item.material !== "N/A") {
        const qty = parseFloat(item.quantity) || 0
        if (missingMaterials.has(item.material)) {
          missingMaterials.set(item.material, missingMaterials.get(item.material) + qty)
        } else {
          missingMaterials.set(item.material, qty)
        }
      }
    })
    
    return Array.from(missingMaterials.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([material, quantity]) => ({ material, quantity }))
  }

  // Generar insights automáticos
  const generateInsights = () => {
    if (!analysisResults) return []
    
    const insights = []
    const metrics = calculateAdvancedMetrics()
    
    if (!metrics) return []
    
    // Insight de eficiencia
    if (metrics.efficiency >= 80) {
      insights.push({
        type: "success",
        message: `¡Excelente! Puedes fabricar el ${metrics.efficiency.toFixed(1)}% de las pulgadas totales.`,
        icon: "check"
      })
    } else if (metrics.efficiency >= 50) {
      insights.push({
        type: "warning",
        message: `Eficiencia moderada: ${metrics.efficiency.toFixed(1)}% de fabricabilidad.`,
        icon: "alert"
      })
    } else {
      insights.push({
        type: "error",
        message: `Atención: Solo el ${metrics.efficiency.toFixed(1)}% es fabricable. Revisa materiales faltantes.`,
        icon: "alert"
      })
    }
    
    // Insight de spooles en HOLD
    if (metrics.holdCount > 0) {
      insights.push({
        type: "info",
        message: `Hay ${metrics.holdCount} spooles en HOLD esperando revisión de ingeniería.`,
        icon: "clock"
      })
    }
    
    // Insight de materiales críticos
    if (metrics.criticalMaterialsCount > 0) {
      insights.push({
        type: "warning",
        message: `Se detectaron ${metrics.criticalMaterialsCount} materiales críticos faltantes.`,
        icon: "package"
      })
    }
    
    // Insight de producción inmediata
    const immediateCount = analysisResults.immediateAnalysis.canProduce.length
    if (immediateCount > 0) {
      insights.push({
        type: "success",
        message: `${immediateCount} spooles pueden fabricarse inmediatamente con stock actual.`,
        icon: "zap"
      })
    }
    
    return insights
  }

  const advancedMetrics = calculateAdvancedMetrics()
  const topMaterials = calculateTopMaterials()
  const criticalMaterialsList = calculateCriticalMaterials()
  const insights = generateInsights()

  // Filtrar datos para las tablas
  const calculateFilteredFabricable = [
    ...(analysisResults?.immediateAnalysis?.canProduce?.filter((support) =>
      support.name.toLowerCase().includes(fabricableFilter.toLowerCase()),
    ) || []),
    ...(analysisResults?.projectedAnalysis?.canProduce?.filter((support) =>
      support.name.toLowerCase().includes(fabricableFilter.toLowerCase()),
    ) || []),
  ]

  const filteredFabricable = calculateFilteredFabricable

  const calculateFilteredNonFabricable =
    analysisResults?.projectedAnalysis?.cannotProduce?.filter((support) =>
      support.name.toLowerCase().includes(nonFabricableFilter.toLowerCase()),
    ) || []

  const filteredNonFabricable = calculateFilteredNonFabricable

  return (
    <div
      className={`flex min-h-screen transition-colors duration-300 ${darkMode ? "dark bg-gray-900" : "bg-slate-50"}`}
    >
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 transition-all duration-300 ease-in-out transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 lg:static lg:inset-0 shadow-lg ${
          darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-slate-200"
        } border-r`}
      >
        <div
          className={`flex items-center justify-between h-20 px-8 border-b ${darkMode ? "border-gray-700" : "border-slate-200"}`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-teal-600 rounded-xl">
              <Factory className="h-6 w-6 text-white" />
            </div>
            <span className={`text-xl font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}>FabControl</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className={`lg:hidden ${darkMode ? "text-gray-400 hover:bg-gray-700" : "text-slate-600 hover:bg-slate-100"}`}
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="mt-8 px-6">
          <div className="space-y-2">
            <button
              onClick={() => setActiveSection("supports")}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                activeSection === "supports"
                  ? "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-900/50 dark:text-teal-300 dark:border-teal-700"
                  : `${darkMode ? "text-gray-300 hover:bg-gray-700 hover:text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }`}
            >
              <Cog className="mr-3 h-5 w-5" />
              Gestión de Spooles
            </button>

            <button
              onClick={() => setActiveSection("stock")}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                activeSection === "stock"
                  ? "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-900/50 dark:text-teal-300 dark:border-teal-700"
                  : `${darkMode ? "text-gray-300 hover:bg-gray-700 hover:text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }`}
            >
              <Warehouse className="mr-3 h-5 w-5" />
              Stock de Materiales
            </button>

            <button
              onClick={() => setActiveSection("analysis")}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                activeSection === "analysis"
                  ? "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-900/50 dark:text-teal-300 dark:border-teal-700"
                  : `${darkMode ? "text-gray-300 hover:bg-gray-700 hover:text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }`}
            >
              <BarChart3 className="mr-3 h-5 w-5" />
              Análisis de Fabricación
            </button>
          </div>

          <div className={`mt-12 pt-6 border-t ${darkMode ? "border-gray-700" : "border-slate-200"}`}>
            <button
              onClick={restoreApp}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                darkMode
                  ? "text-gray-300 hover:bg-gray-700 hover:text-white"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <RotateCcw className="mr-3 h-5 w-5" />
              Restaurar Aplicación
            </button>

            <button
              onClick={exportResults}
              disabled={!analysisResults}
              className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 mt-2 ${
                !analysisResults
                  ? `${darkMode ? "text-gray-500 cursor-not-allowed" : "text-slate-400 cursor-not-allowed"}`
                  : `${darkMode ? "text-gray-300 hover:bg-gray-700 hover:text-white" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`
              }`}
            >
              <FileSpreadsheet className="mr-3 h-5 w-5" />
              Exportar Excel
            </button>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:ml-0">
        {/* Header */}
        <header
          className={`border-b shadow-sm ${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-slate-200"}`}
        >
          <div className="flex items-center justify-between h-20 px-8">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <h1 className={`text-2xl font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}>
                  Sistema de Gestión de Fabricación
                </h1>
                <p className={`text-sm mt-1 ${darkMode ? "text-gray-400" : "text-slate-600"}`}>
                  Control integral de spooles y materiales
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => setDarkMode(!darkMode)}
                variant="outline"
                size="sm"
                className={`${darkMode ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"} bg-transparent`}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button
                onClick={restoreApp}
                variant="outline"
                size="sm"
                className={`${darkMode ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"} bg-transparent`}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Restaurar
              </Button>
            </div>
          </div>
        </header>

        {/* Status Messages */}
        {statusMessage && (
          <div className="px-8 pt-6">
            <Alert
              className={`border-l-4 rounded-xl ${
                statusMessage.type === "success"
                  ? "border-l-emerald-500 bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800"
                  : "border-l-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
              }`}
            >
              <div className="flex items-center">
                {statusMessage.type === "success" ? (
                  <CheckCircle className="h-5 w-5 text-emerald-600 mr-3 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600 mr-3 dark:text-red-400" />
                )}
                <AlertDescription
                  className={
                    statusMessage.type === "success"
                      ? "text-emerald-800 dark:text-emerald-200"
                      : "text-red-800 dark:text-red-200"
                  }
                >
                  {statusMessage.message}
                </AlertDescription>
              </div>
            </Alert>
          </div>
        )}

        <div className="p-8">
          {/* Supports Section */}
          {activeSection === "supports" && (
            <Card
              className={`shadow-sm rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
            >
              <CardHeader className="pb-6">
                <CardTitle
                  className={`flex items-center space-x-3 text-xl ${darkMode ? "text-white" : "text-slate-900"}`}
                >
                  <div className="p-2 bg-teal-100 rounded-lg dark:bg-teal-900/50">
                    <Cog className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <span>Gestión de Spooles</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-8">
                <div className="grid lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div>
                      <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                        Cargar desde archivo CSV
                      </h3>
                      <div className="space-y-4">
                        <input
                          ref={supportFileRef}
                          type="file"
                          accept=".csv"
                          className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                            darkMode
                              ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                              : "text-slate-600"
                          }`}
                        />
                        <Button
                          onClick={loadSupports}
                          className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          Cargar desde CSV
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                        Cargar datos masivamente
                      </h3>
                      <Textarea
                        placeholder="Formato: Spool;Material;Cantidad;Prioridad;Estado;Pulgadas;Tipo&#10;Tipos válidos: MATERIAL, SOPORTE, ACCESORIO, CAÑO (opcional)&#10;Ejemplo: SP-001;Caño 2&quot;;50;1;ACTUALIZADO;120.5;MATERIAL"
                        className={`min-h-[120px] rounded-xl resize-none ${
                          darkMode ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400" : "border-slate-300"
                        }`}
                        onChange={(e) => {
                          if (e.target.value) {
                            loadSupportsBulk(e.target.value)
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className={`flex justify-between items-center pt-6 border-t ${darkMode ? "border-gray-700" : "border-slate-200"}`}
                >
                  <div
                    className={`flex items-center space-x-2 text-sm ${darkMode ? "text-gray-400" : "text-slate-600"}`}
                  >
                    <span className="font-medium">{spools.length}</span>
                    <span>spooles cargados</span>
                  </div>
                  <Button
                    onClick={deleteAllSupports}
                    variant="outline"
                    className={`rounded-xl bg-transparent ${
                      darkMode
                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                        : "border-red-300 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Eliminar Todos
                  </Button>
                </div>

                <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Nombre
                          </th>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Materiales
                          </th>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Prioridad
                          </th>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Estado
                          </th>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Pulgadas
                          </th>
                          <th
                            className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                          >
                            Acción
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {spools.map((spool, index) => (
                          <tr
                            key={index}
                            className={`border-b transition-colors ${
                              darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                            }`}
                          >
                            <td
                              className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                            >
                              {spool.name}
                            </td>
                            <td className="py-4 px-4">
                              {spool.materials.map((m, i) => (
                                <div
                                  key={i}
                                  className={`text-sm mb-1 ${darkMode ? "text-gray-300" : "text-slate-600"}`}
                                >
                                  {m.material}{" "}
                                  <span className={darkMode ? "text-gray-500" : "text-slate-400"}>({m.quantity})</span>
                                </div>
                              ))}
                            </td>
                            <td className="py-4 px-4">
                              <Badge
                                variant="outline"
                                className={`rounded-lg ${
                                  darkMode ? "border-gray-600 text-gray-300" : "border-slate-300 text-slate-700"
                                }`}
                              >
                                P{spool.priority}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <Badge
                                variant={spool.status === "ACTUALIZADO" ? "default" : "secondary"}
                                className={`rounded-lg ${
                                  spool.status === "ACTUALIZADO"
                                    ? "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700"
                                    : "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700"
                                }`}
                              >
                                {spool.status === "ACTUALIZADO" && <CheckCircle className="w-3 h-3 mr-1" />}
                                {spool.status === "HOLD" && <Clock className="w-3 h-3 mr-1" />}
                                {spool.status}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <Badge
                                variant="outline"
                                className={`rounded-lg ${
                                  darkMode ? "border-gray-600 text-gray-300" : "border-slate-300 text-slate-700"
                                }`}
                              >
                                {spool.inches.toFixed(1).replace(".", ",")}"
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <Button
                                onClick={() => deleteSupport(index)}
                                variant="outline"
                                size="sm"
                                className={`rounded-lg ${
                                  darkMode
                                    ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                    : "border-red-300 text-red-700 hover:bg-red-50"
                                }`}
                              >
                                Eliminar
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stock Section */}
          {activeSection === "stock" && (
            <Card
              className={`shadow-sm rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
            >
              <CardHeader className="pb-6">
                <CardTitle
                  className={`flex items-center space-x-3 text-xl ${darkMode ? "text-white" : "text-slate-900"}`}
                >
                  <div className="p-2 bg-teal-100 rounded-lg dark:bg-teal-900/50">
                    <Warehouse className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <span>Stock de Materiales</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="primary" className="w-full">
                  <TabsList
                    className={`grid w-full grid-cols-7 rounded-xl p-1 ${darkMode ? "bg-gray-700" : "bg-slate-100"}`}
                  >
                    <TabsTrigger
                      value="primary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Primario
                    </TabsTrigger>
                    <TabsTrigger
                      value="secondary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Secundario
                    </TabsTrigger>
                    <TabsTrigger
                      value="tertiary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Terciario
                    </TabsTrigger>
                    <TabsTrigger
                      value="quaternary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Cuaternario
                    </TabsTrigger>
                    <TabsTrigger
                      value="quinary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Quinario
                    </TabsTrigger>
                    <TabsTrigger
                      value="senary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Senario
                    </TabsTrigger>
                    <TabsTrigger
                      value="septenary"
                      className={`rounded-lg ${
                        darkMode
                          ? "data-[state=active]:bg-gray-600 data-[state=active]:shadow-sm"
                          : "data-[state=active]:bg-white data-[state=active]:shadow-sm"
                      }`}
                    >
                      Septenario
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="primary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              ref={stockFileRef}
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={() => {
                                const file = stockFileRef.current?.files?.[0]
                                if (file) {
                                  const reader = new FileReader()
                                  reader.onload = (e) => {
                                    processStockData(e.target?.result as string, "primary")
                                    showStatusMessage("Stock cargado correctamente.", "success")
                                  }
                                  reader.readAsText(file)
                                }
                              }}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                processStockData(e.target.value, "primary")
                                showStatusMessage("Stock cargado correctamente.", "success")
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stock.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stock]
                                      newStock.splice(index, 1)
                                      setStock(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="secondary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileSecondary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockSecondary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkSecondary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockSecondary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockSecondary]
                                      newStock.splice(index, 1)
                                      setStockSecondary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Resto de tabs con el mismo patrón de dark mode... */}
                  <TabsContent value="tertiary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileTertiary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockTertiary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad;fecha_llegada;orden_compra&#10;Ejemplo: Caño 2&quot;;150.5;15/01/2025;OC-2025-001"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkTertiary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Fecha de Llegada
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockTertiary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.arrivalDate || "N/A"}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockTertiary]
                                      newStock.splice(index, 1)
                                      setStockTertiary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  {/* Tabs restantes con el mismo patrón... */}
                  <TabsContent value="quaternary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileQuaternary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockQuaternary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad;fecha_llegada;orden_compra&#10;Ejemplo: Caño 2&quot;;150.5;15/01/2025;OC-2025-001"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkQuaternary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Fecha de Llegada
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockQuaternary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.arrivalDate || "N/A"}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockQuaternary]
                                      newStock.splice(index, 1)
                                      setStockQuaternary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="quinary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileQuinary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockQuinary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad;fecha_llegada;orden_compra&#10;Ejemplo: Caño 2&quot;;150.5;15/01/2025;OC-2025-001"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkQuinary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Fecha de Llegada
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockQuinary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.arrivalDate || "N/A"}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockQuinary]
                                      newStock.splice(index, 1)
                                      setStockQuinary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="senary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileSenary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockSenary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad;fecha_llegada;orden_compra&#10;Ejemplo: Caño 2&quot;;150.5;15/01/2025;OC-2025-001"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkSenary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Fecha de Llegada
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockSenary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.arrivalDate || "N/A"}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockSenary]
                                      newStock.splice(index, 1)
                                      setStockSenary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="septenary" className="space-y-6 mt-8">
                    <div className="grid lg:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar desde archivo CSV
                          </h3>
                          <div className="space-y-4">
                            <input
                              id="stockFileSeptenary"
                              type="file"
                              accept=".csv"
                              className={`block w-full text-sm file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 transition-colors ${
                                darkMode
                                  ? "text-gray-300 file:bg-teal-900/50 file:text-teal-300 hover:file:bg-teal-900/70"
                                  : "text-slate-600"
                              }`}
                            />
                            <Button
                              onClick={loadStockSeptenary}
                              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3"
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Cargar desde CSV
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <h3 className={`text-lg font-medium mb-4 ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Cargar datos masivamente
                          </h3>
                          <Textarea
                            placeholder="Formato: material;cantidad;fecha_llegada;orden_compra&#10;Ejemplo: Caño 2&quot;;150.5;15/01/2025;OC-2025-001"
                            className={`min-h-[120px] rounded-xl resize-none ${
                              darkMode
                                ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400"
                                : "border-slate-300"
                            }`}
                            onChange={(e) => {
                              if (e.target.value) {
                                loadStockBulkSeptenary(e.target.value)
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={`rounded-2xl p-6 ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className={`border-b ${darkMode ? "border-gray-600" : "border-slate-200"}`}>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Material
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Cantidad
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Fecha de Llegada
                              </th>
                              <th
                                className={`text-left py-4 px-4 text-sm font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}
                              >
                                Acción
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {stockSeptenary.map((item, index) => (
                              <tr
                                key={index}
                                className={`border-b transition-colors ${
                                  darkMode ? "border-gray-600 hover:bg-gray-600" : "border-slate-100 hover:bg-white"
                                }`}
                              >
                                <td
                                  className={`py-4 px-4 text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}
                                >
                                  {item.material}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.quantity.toFixed(2).replace(".", ",")}
                                </td>
                                <td className={`py-4 px-4 text-sm ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                  {item.arrivalDate || "N/A"}
                                </td>
                                <td className="py-4 px-4">
                                  <Button
                                    onClick={() => {
                                      const newStock = [...stockSeptenary]
                                      newStock.splice(index, 1)
                                      setStockSeptenary(newStock)
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className={`rounded-lg ${
                                      darkMode
                                        ? "border-red-600 text-red-400 hover:bg-red-900/20"
                                        : "border-red-300 text-red-700 hover:bg-red-50"
                                    }`}
                                  >
                                    Eliminar
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}

          {/* Analysis Section */}
          {activeSection === "analysis" && (
            <div className="space-y-8">
              <Card
                className={`shadow-sm rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
              >
                <CardHeader className="pb-6">
                  <CardTitle
                    className={`flex items-center space-x-3 text-xl ${darkMode ? "text-white" : "text-slate-900"}`}
                  >
                    <div className="p-2 bg-teal-100 rounded-lg dark:bg-teal-900/50">
                      <BarChart3 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    </div>
                    <span>Análisis de Fabricación</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={analyzeProduction}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-4 text-lg font-medium shadow-lg hover:shadow-xl transition-all"
                    size="lg"
                    data-testid="analyze-production-button"
                  >
                    <Cog className="mr-3 h-5 w-5" />
                    Iniciar Análisis de Fabricación
                  </Button>
                </CardContent>
              </Card>

              {analysisResults && (
                <>
                  {/* Insights Section */}
                  {insights.length > 0 && (
                    <div className="space-y-3">
                      {insights.map((insight, index) => (
                        <Alert
                          key={index}
                          className={`border-l-4 rounded-xl ${
                            insight.type === "success"
                              ? "border-l-emerald-500 bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800"
                              : insight.type === "warning"
                              ? "border-l-amber-500 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800"
                              : insight.type === "error"
                              ? "border-l-red-500 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
                              : "border-l-blue-500 bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800"
                          }`}
                        >
                          <div className="flex items-center">
                            {insight.icon === "check" && (
                              <CheckCircle className="h-5 w-5 text-emerald-600 mr-3 dark:text-emerald-400" />
                            )}
                            {insight.icon === "alert" && (
                              <AlertTriangle className="h-5 w-5 text-amber-600 mr-3 dark:text-amber-400" />
                            )}
                            {insight.icon === "clock" && (
                              <Clock className="h-5 w-5 text-blue-600 mr-3 dark:text-blue-400" />
                            )}
                            {insight.icon === "package" && (
                              <Package className="h-5 w-5 text-amber-600 mr-3 dark:text-amber-400" />
                            )}
                            {insight.icon === "zap" && (
                              <Zap className="h-5 w-5 text-emerald-600 mr-3 dark:text-emerald-400" />
                            )}
                            <AlertDescription
                              className={
                                insight.type === "success"
                                  ? "text-emerald-800 dark:text-emerald-200 font-medium"
                                  : insight.type === "warning"
                                  ? "text-amber-800 dark:text-amber-200 font-medium"
                                  : insight.type === "error"
                                  ? "text-red-800 dark:text-red-200 font-medium"
                                  : "text-blue-800 dark:text-blue-200 font-medium"
                              }
                            >
                              {insight.message}
                            </AlertDescription>
                          </div>
                        </Alert>
                      ))}
                    </div>
                  )}

                  {/* KPI Cards - Reorganizadas: 2 filas de 4 */}
                  {/* FILA 1: SPOOLES */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Total Spooles */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-blue-900/50 to-blue-800/50 border-blue-700"
                          : "from-blue-50 to-blue-100 border-blue-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-blue-300" : "text-blue-700"}`}>
                              {advancedMetrics?.totalSpools || 0}
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-blue-400" : "text-blue-600"}`}>
                              Total Spooles
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-blue-800/50" : "bg-blue-200"}`}>
                            <Layers className={`h-7 w-7 ${darkMode ? "text-blue-300" : "text-blue-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Spooles Fabricables */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-emerald-900/50 to-emerald-800/50 border-emerald-700"
                          : "from-emerald-50 to-emerald-100 border-emerald-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-emerald-300" : "text-emerald-700"}`}>
                              {advancedMetrics?.fabricableCount || 0}
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-emerald-400" : "text-emerald-600"}`}>
                              Spooles Fabricables
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-emerald-800/50" : "bg-emerald-200"}`}>
                            <CheckCircle className={`h-7 w-7 ${darkMode ? "text-emerald-300" : "text-emerald-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Spooles Proyectados */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-purple-900/50 to-purple-800/50 border-purple-700"
                          : "from-purple-50 to-purple-100 border-purple-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-purple-300" : "text-purple-700"}`}>
                              {advancedMetrics?.projectedCount || 0}
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-purple-400" : "text-purple-600"}`}>
                              Spooles Proyectados
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-purple-800/50" : "bg-purple-200"}`}>
                            <Calendar className={`h-7 w-7 ${darkMode ? "text-purple-300" : "text-purple-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Spooles No Fabricables */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-red-900/50 to-red-800/50 border-red-700"
                          : "from-red-50 to-red-100 border-red-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-red-300" : "text-red-700"}`}>
                              {advancedMetrics?.nonFabricableCount || 0}
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-red-400" : "text-red-600"}`}>
                              Spooles No Fabricables
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-red-800/50" : "bg-red-200"}`}>
                            <XCircle className={`h-7 w-7 ${darkMode ? "text-red-300" : "text-red-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* FILA 2: PULGADAS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Pulgadas Totales */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-slate-900/50 to-slate-800/50 border-slate-700"
                          : "from-slate-50 to-slate-100 border-slate-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-slate-300" : "text-slate-700"}`}>
                              {advancedMetrics?.totalInches.toFixed(1).replace(".", ",") || 0}"
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-slate-400" : "text-slate-600"}`}>
                              Pulgadas Totales
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-slate-800/50" : "bg-slate-200"}`}>
                            <BarChart3 className={`h-7 w-7 ${darkMode ? "text-slate-300" : "text-slate-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Pulgadas Fabricables (Inmediatas + Proyectadas) */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-green-900/50 to-green-800/50 border-green-700"
                          : "from-green-50 to-green-100 border-green-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-green-300" : "text-green-700"}`}>
                              {advancedMetrics?.fabricableInches.toFixed(1).replace(".", ",") || 0}"
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-green-400" : "text-green-600"}`}>
                              Pulgadas Fabricables
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-green-800/50" : "bg-green-200"}`}>
                            <CheckCircle className={`h-7 w-7 ${darkMode ? "text-green-300" : "text-green-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Pulgadas Proyectadas */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-cyan-900/50 to-cyan-800/50 border-cyan-700"
                          : "from-cyan-50 to-cyan-100 border-cyan-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-cyan-300" : "text-cyan-700"}`}>
                              {inchesMetrics.projected.toFixed(1).replace(".", ",")}"
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-cyan-400" : "text-cyan-600"}`}>
                              Pulgadas Proyectadas
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-cyan-800/50" : "bg-cyan-200"}`}>
                            <TrendingUp className={`h-7 w-7 ${darkMode ? "text-cyan-300" : "text-cyan-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Pulgadas No Fabricables */}
                    <Card
                      className={`shadow-lg rounded-2xl bg-gradient-to-br transform hover:scale-105 transition-all ${
                        darkMode
                          ? "from-orange-900/50 to-orange-800/50 border-orange-700"
                          : "from-orange-50 to-orange-100 border-orange-200"
                      }`}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className={`text-4xl font-bold ${darkMode ? "text-orange-300" : "text-orange-700"}`}>
                              {advancedMetrics?.nonFabricableInches.toFixed(1).replace(".", ",") || 0}"
                            </div>
                            <div className={`text-xs font-medium mt-1 ${darkMode ? "text-orange-400" : "text-orange-600"}`}>
                              Pulgadas No Fabricables
                            </div>
                          </div>
                          <div className={`p-3 rounded-xl ${darkMode ? "bg-orange-800/50" : "bg-orange-200"}`}>
                            <AlertCircle className={`h-7 w-7 ${darkMode ? "text-orange-300" : "text-orange-700"}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Top Materials Section */}
                  {(topMaterials || criticalMaterialsList) && (
                    <div className="grid lg:grid-cols-2 gap-8">
                      {/* Top Materiales Utilizados */}
                      {topMaterials && topMaterials.length > 0 && (
                        <Card
                          className={`shadow-lg rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                        >
                          <CardHeader>
                            <CardTitle className={`text-lg font-semibold flex items-center ${darkMode ? "text-white" : "text-slate-900"}`}>
                              <TrendingUp className="mr-2 h-5 w-5 text-emerald-600" />
                              Top 5 Materiales Más Utilizados
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-4">
                              {topMaterials.map((item, index) => (
                                <div key={index} className="flex items-center">
                                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
                                    {index + 1}
                                  </div>
                                  <div className="ml-3 flex-1">
                                    <div className={`text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}>
                                      {item.material}
                                    </div>
                                    <div className="mt-1 relative pt-1">
                                      <div className="overflow-hidden h-2 text-xs flex rounded-full bg-emerald-200 dark:bg-emerald-900/30">
                                        <div
                                          style={{
                                            width: `${Math.min(100, (item.quantity / (topMaterials[0]?.quantity || 1)) * 100)}%`,
                                          }}
                                          className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-emerald-500"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className={`ml-3 text-sm font-bold ${darkMode ? "text-emerald-400" : "text-emerald-700"}`}>
                                    {item.quantity.toFixed(2)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Materiales Críticos Faltantes */}
                      {criticalMaterialsList && criticalMaterialsList.length > 0 && (
                        <Card
                          className={`shadow-lg rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                        >
                          <CardHeader>
                            <CardTitle className={`text-lg font-semibold flex items-center ${darkMode ? "text-white" : "text-slate-900"}`}>
                              <AlertTriangle className="mr-2 h-5 w-5 text-amber-600" />
                              Top 5 Materiales Críticos Faltantes
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-4">
                              {criticalMaterialsList.map((item, index) => (
                                <div key={index} className="flex items-center">
                                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-bold text-sm">
                                    {index + 1}
                                  </div>
                                  <div className="ml-3 flex-1">
                                    <div className={`text-sm font-medium ${darkMode ? "text-white" : "text-slate-900"}`}>
                                      {item.material}
                                    </div>
                                    <div className="mt-1 relative pt-1">
                                      <div className="overflow-hidden h-2 text-xs flex rounded-full bg-amber-200 dark:bg-amber-900/30">
                                        <div
                                          style={{
                                            width: `${Math.min(100, (item.quantity / (criticalMaterialsList[0]?.quantity || 1)) * 100)}%`,
                                          }}
                                          className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-amber-500"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className={`ml-3 text-sm font-bold ${darkMode ? "text-amber-400" : "text-amber-700"}`}>
                                    {item.quantity.toFixed(2)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  )}

                  {/* Enhanced Charts Section */}
                  {chartData && (
                    <div className="grid lg:grid-cols-2 gap-8">
                      {/* Stacked Bar Chart - Análisis por Prioridad */}
                      <Card
                        className={`shadow-lg rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                      >
                        <CardHeader>
                          <CardTitle className={`text-lg font-semibold flex items-center ${darkMode ? "text-white" : "text-slate-900"}`}>
                            <BarChart3 className="mr-2 h-5 w-5 text-teal-600" />
                            Análisis por Prioridad (Stacked)
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="h-80">
                            <Bar
                              data={{
                                labels: chartData.priorities.map((p) => `P${p}`),
                                datasets: [
                                  {
                                    label: "Fabricables",
                                    data: chartData.priorities.map((p) => chartData.priorityData[p].canProduceInches),
                                    backgroundColor: "rgba(34, 197, 94, 0.85)",
                                    borderColor: "rgba(34, 197, 94, 1)",
                                    borderWidth: 2,
                                    borderRadius: 6,
                                  },
                                  {
                                    label: "No Fabricables",
                                    data: chartData.priorities.map(
                                      (p) => chartData.priorityData[p].cannotProduceInches,
                                    ),
                                    backgroundColor: "rgba(239, 68, 68, 0.85)",
                                    borderColor: "rgba(239, 68, 68, 1)",
                                    borderWidth: 2,
                                    borderRadius: 6,
                                  },
                                ],
                              }}
                              options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                interaction: {
                                  mode: "index" as const,
                                  intersect: false,
                                },
                                plugins: {
                                  legend: {
                                    position: "top" as const,
                                    labels: {
                                      color: darkMode ? "#e5e7eb" : "#374151",
                                      padding: 15,
                                      font: {
                                        size: 12,
                                        weight: "bold" as const,
                                      },
                                    },
                                  },
                                  title: {
                                    display: true,
                                    text: "Pulgadas por Nivel de Prioridad",
                                    color: darkMode ? "#e5e7eb" : "#374151",
                                    font: {
                                      size: 14,
                                      weight: "bold" as const,
                                    },
                                    padding: 20,
                                  },
                                  tooltip: {
                                    backgroundColor: darkMode ? "rgba(31, 41, 55, 0.95)" : "rgba(255, 255, 255, 0.95)",
                                    titleColor: darkMode ? "#e5e7eb" : "#374151",
                                    bodyColor: darkMode ? "#e5e7eb" : "#374151",
                                    borderColor: darkMode ? "#4b5563" : "#e5e7eb",
                                    borderWidth: 1,
                                    padding: 12,
                                    displayColors: true,
                                    callbacks: {
                                      label: function(context) {
                                        let label = context.dataset.label || '';
                                        if (label) {
                                          label += ': ';
                                        }
                                        label += context.parsed.y.toFixed(1) + '"';
                                        return label;
                                      }
                                    }
                                  },
                                },
                                scales: {
                                  x: {
                                    stacked: true,
                                    ticks: {
                                      color: darkMode ? "#9ca3af" : "#6b7280",
                                      font: {
                                        size: 11,
                                        weight: "bold" as const,
                                      },
                                    },
                                    grid: {
                                      color: darkMode ? "rgba(55, 65, 81, 0.3)" : "rgba(229, 231, 235, 0.5)",
                                      display: false,
                                    },
                                  },
                                  y: {
                                    stacked: true,
                                    ticks: {
                                      color: darkMode ? "#9ca3af" : "#6b7280",
                                      font: {
                                        size: 11,
                                      },
                                    },
                                    grid: {
                                      color: darkMode ? "rgba(55, 65, 81, 0.3)" : "rgba(229, 231, 235, 0.5)",
                                    },
                                  },
                                },
                              }}
                            />
                          </div>
                        </CardContent>
                      </Card>

                      {/* Doughnut Chart - Estado de Spooles */}
                      <Card
                        className={`shadow-lg rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                      >
                        <CardHeader>
                          <CardTitle className={`text-lg font-semibold flex items-center ${darkMode ? "text-white" : "text-slate-900"}`}>
                            <Activity className="mr-2 h-5 w-5 text-purple-600" />
                            Distribución por Estado
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="h-80 flex items-center justify-center">
                            <Doughnut
                              data={{
                                labels: ["Fabricables", "No Fabricables", "En Hold"],
                                datasets: [
                                  {
                                    data: [
                                      inchesMetrics.immediate + inchesMetrics.projected,
                                      inchesMetrics.nonFabricable,
                                      chartData.holdData.totalInches,
                                    ],
                                    backgroundColor: [
                                      "rgba(34, 197, 94, 0.85)",
                                      "rgba(239, 68, 68, 0.85)",
                                      "rgba(251, 191, 36, 0.85)",
                                    ],
                                    borderColor: [
                                      "rgba(34, 197, 94, 1)",
                                      "rgba(239, 68, 68, 1)",
                                      "rgba(251, 191, 36, 1)",
                                    ],
                                    borderWidth: 3,
                                    hoverOffset: 15,
                                  },
                                ],
                              }}
                              options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                cutout: "65%",
                                plugins: {
                                  legend: {
                                    position: "bottom" as const,
                                    labels: {
                                      color: darkMode ? "#e5e7eb" : "#374151",
                                      padding: 20,
                                      font: {
                                        size: 12,
                                        weight: "bold" as const,
                                      },
                                      usePointStyle: true,
                                      pointStyle: "circle",
                                    },
                                  },
                                  title: {
                                    display: true,
                                    text: "Pulgadas Totales por Estado",
                                    color: darkMode ? "#e5e7eb" : "#374151",
                                    font: {
                                      size: 14,
                                      weight: "bold" as const,
                                    },
                                    padding: 20,
                                  },
                                  tooltip: {
                                    backgroundColor: darkMode ? "rgba(31, 41, 55, 0.95)" : "rgba(255, 255, 255, 0.95)",
                                    titleColor: darkMode ? "#e5e7eb" : "#374151",
                                    bodyColor: darkMode ? "#e5e7eb" : "#374151",
                                    borderColor: darkMode ? "#4b5563" : "#e5e7eb",
                                    borderWidth: 1,
                                    padding: 12,
                                    displayColors: true,
                                    callbacks: {
                                      label: function(context) {
                                        const label = context.label || '';
                                        const value = context.parsed || 0;
                                        const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                                        const percentage = ((value / total) * 100).toFixed(1);
                                        return `${label}: ${value.toFixed(1)}" (${percentage}%)`;
                                      }
                                    }
                                  },
                                },
                              }}
                            />
                          </div>
                          <div className="mt-4 flex justify-center">
                            <div className="text-center">
                              <div className={`text-3xl font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>
                                {(advancedMetrics?.efficiency || 0).toFixed(1)}%
                              </div>
                              <div className={`text-sm ${darkMode ? "text-gray-400" : "text-slate-600"}`}>
                                Eficiencia Total
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* Enhanced Area Chart - Proyección Temporal */}
                  {projectionData && projectionData.labels.length > 0 && (
                    <Card
                      className={`shadow-lg rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                    >
                      <CardHeader>
                        <CardTitle className={`text-lg font-semibold flex items-center ${darkMode ? "text-white" : "text-slate-900"}`}>
                          <TrendingUp className="mr-2 h-5 w-5 text-blue-600" />
                          Proyección Temporal de Fabricación
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-80">
                          <Line
                            data={{
                              labels: projectionData.labels,
                              datasets: [
                                {
                                  label: "Pulgadas Proyectadas",
                                  data: projectionData.inches,
                                  borderColor: "rgba(59, 130, 246, 1)",
                                  backgroundColor: "rgba(59, 130, 246, 0.2)",
                                  fill: true,
                                  tension: 0.4,
                                  borderWidth: 3,
                                  pointRadius: 5,
                                  pointHoverRadius: 8,
                                  pointBackgroundColor: "rgba(59, 130, 246, 1)",
                                  pointBorderColor: "#fff",
                                  pointBorderWidth: 2,
                                  pointHoverBackgroundColor: "#fff",
                                  pointHoverBorderColor: "rgba(59, 130, 246, 1)",
                                  pointHoverBorderWidth: 3,
                                },
                                {
                                  label: "Spooles Proyectados",
                                  data: projectionData.count,
                                  borderColor: "rgba(168, 85, 247, 1)",
                                  backgroundColor: "rgba(168, 85, 247, 0.1)",
                                  fill: true,
                                  tension: 0.4,
                                  borderWidth: 2,
                                  borderDash: [5, 5],
                                  pointRadius: 4,
                                  pointHoverRadius: 7,
                                  pointBackgroundColor: "rgba(168, 85, 247, 1)",
                                  pointBorderColor: "#fff",
                                  pointBorderWidth: 2,
                                  yAxisID: "y1",
                                },
                              ],
                            }}
                            options={{
                              responsive: true,
                              maintainAspectRatio: false,
                              interaction: {
                                mode: "index" as const,
                                intersect: false,
                              },
                              plugins: {
                                legend: {
                                  position: "top" as const,
                                  labels: {
                                    color: darkMode ? "#e5e7eb" : "#374151",
                                    padding: 15,
                                    font: {
                                      size: 12,
                                      weight: "bold" as const,
                                    },
                                    usePointStyle: true,
                                  },
                                },
                                title: {
                                  display: true,
                                  text: "Producción Proyectada por Fecha",
                                  color: darkMode ? "#e5e7eb" : "#374151",
                                  font: {
                                    size: 14,
                                    weight: "bold" as const,
                                  },
                                  padding: 20,
                                },
                                tooltip: {
                                  backgroundColor: darkMode ? "rgba(31, 41, 55, 0.95)" : "rgba(255, 255, 255, 0.95)",
                                  titleColor: darkMode ? "#e5e7eb" : "#374151",
                                  bodyColor: darkMode ? "#e5e7eb" : "#374151",
                                  borderColor: darkMode ? "#4b5563" : "#e5e7eb",
                                  borderWidth: 1,
                                  padding: 12,
                                  displayColors: true,
                                  callbacks: {
                                    label: function(context) {
                                      let label = context.dataset.label || '';
                                      if (label) {
                                        label += ': ';
                                      }
                                      if (context.dataset.yAxisID === "y1") {
                                        label += context.parsed.y + ' spooles';
                                      } else {
                                        label += context.parsed.y.toFixed(1) + '"';
                                      }
                                      return label;
                                    }
                                  }
                                },
                              },
                              scales: {
                                x: {
                                  ticks: {
                                    color: darkMode ? "#9ca3af" : "#6b7280",
                                    font: {
                                      size: 10,
                                    },
                                    maxRotation: 45,
                                    minRotation: 45,
                                  },
                                  grid: {
                                    color: darkMode ? "rgba(55, 65, 81, 0.3)" : "rgba(229, 231, 235, 0.5)",
                                    display: true,
                                  },
                                },
                                y: {
                                  type: "linear" as const,
                                  display: true,
                                  position: "left" as const,
                                  title: {
                                    display: true,
                                    text: "Pulgadas",
                                    color: darkMode ? "#9ca3af" : "#6b7280",
                                  },
                                  ticks: {
                                    color: darkMode ? "#9ca3af" : "#6b7280",
                                    font: {
                                      size: 11,
                                    },
                                  },
                                  grid: {
                                    color: darkMode ? "rgba(55, 65, 81, 0.3)" : "rgba(229, 231, 235, 0.5)",
                                  },
                                },
                                y1: {
                                  type: "linear" as const,
                                  display: true,
                                  position: "right" as const,
                                  title: {
                                    display: true,
                                    text: "Cantidad",
                                    color: darkMode ? "#9ca3af" : "#6b7280",
                                  },
                                  ticks: {
                                    color: darkMode ? "#9ca3af" : "#6b7280",
                                    font: {
                                      size: 11,
                                    },
                                  },
                                  grid: {
                                    drawOnChartArea: false,
                                  },
                                },
                              },
                            }}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Results Tables */}
                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Fabricable Supports Table */}
                    <Card
                      className={`shadow-sm rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                    >
                      <CardHeader className="pb-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className={`text-lg font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Spooles Fabricables ({filteredFabricable.length})
                          </CardTitle>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowFabricableTable(!showFabricableTable)}
                            className={
                              darkMode ? "text-gray-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                            }
                          >
                            {showFabricableTable ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <div className="relative">
                          <Search
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${darkMode ? "text-gray-400" : "text-slate-400"}`}
                          />
                          <Input
                            placeholder="Buscar spooles fabricables..."
                            value={fabricableFilter}
                            onChange={(e) => setFabricableFilter(e.target.value)}
                            className={`pl-10 rounded-xl ${darkMode ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400" : "border-slate-300"}`}
                          />
                        </div>
                      </CardHeader>
                      {showFabricableTable && (
                        <CardContent>
                          <div
                            className={`rounded-2xl p-4 max-h-96 overflow-y-auto ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}
                          >
                            <div className="space-y-3">
                              {filteredFabricable.map((support, index) => (
                                <div
                                  key={index}
                                  className={`p-4 rounded-xl border transition-colors ${
                                    darkMode
                                      ? "border-gray-600 bg-gray-800 hover:bg-gray-750"
                                      : "border-slate-200 bg-white hover:bg-slate-50"
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className={`font-medium ${darkMode ? "text-white" : "text-slate-900"}`}>
                                      {support.name}
                                    </h4>
                                    <div className="flex items-center space-x-2">
                                      <Badge
                                        variant="outline"
                                        className={`rounded-lg ${
                                          darkMode ? "border-gray-600 text-gray-300" : "border-slate-300 text-slate-700"
                                        }`}
                                      >
                                        P{support.priority}
                                      </Badge>
                                      <Badge
                                        variant="outline"
                                        className={`rounded-lg ${
                                          darkMode ? "border-gray-600 text-gray-300" : "border-slate-300 text-slate-700"
                                        }`}
                                      >
                                        {support.inches.toFixed(1).replace(".", ",")}"
                                      </Badge>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                      <span className={`font-medium ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                        Almacén:
                                      </span>
                                      <span className={`ml-2 ${darkMode ? "text-gray-400" : "text-slate-500"}`}>
                                        {support.warehouseUsed}
                                      </span>
                                    </div>
                                    <div>
                                      <span className={`font-medium ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                        Fecha:
                                      </span>
                                      <span className={`ml-2 ${darkMode ? "text-gray-400" : "text-slate-500"}`}>
                                        {support.productionDate}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      )}
                    </Card>

                    {/* Non-Fabricable Supports Table */}
                    <Card
                      className={`shadow-sm rounded-2xl ${darkMode ? "border-gray-700 bg-gray-800" : "border-slate-200 bg-white"}`}
                    >
                      <CardHeader className="pb-4">
                        <div className="flex items-center justify-between">
                          <CardTitle className={`text-lg font-semibold ${darkMode ? "text-white" : "text-slate-900"}`}>
                            Spooles No Fabricables ({filteredNonFabricable.length})
                          </CardTitle>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowNonFabricableTable(!showNonFabricableTable)}
                            className={
                              darkMode ? "text-gray-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                            }
                          >
                            {showNonFabricableTable ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <div className="relative">
                          <Search
                            className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${darkMode ? "text-gray-400" : "text-slate-400"}`}
                          />
                          <Input
                            placeholder="Buscar spooles no fabricables..."
                            value={nonFabricableFilter}
                            onChange={(e) => setNonFabricableFilter(e.target.value)}
                            className={`pl-10 rounded-xl ${darkMode ? "border-gray-600 bg-gray-700 text-white placeholder-gray-400" : "border-slate-300"}`}
                          />
                        </div>
                      </CardHeader>
                      {showNonFabricableTable && (
                        <CardContent>
                          <div
                            className={`rounded-2xl p-4 max-h-96 overflow-y-auto ${darkMode ? "bg-gray-700" : "bg-slate-50"}`}
                          >
                            <div className="space-y-3">
                              {filteredNonFabricable.map((support, index) => (
                                <div
                                  key={index}
                                  className={`p-4 rounded-xl border transition-colors ${
                                    darkMode
                                      ? "border-gray-600 bg-gray-800 hover:bg-gray-750"
                                      : "border-slate-200 bg-white hover:bg-slate-50"
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className={`font-medium ${darkMode ? "text-white" : "text-slate-900"}`}>
                                      {support.name}
                                    </h4>
                                    <Badge
                                      variant={
                                        support.status === "HOLD"
                                          ? "secondary"
                                          : support.status === "MATERIAL OK, FALTA SOPORTE"
                                            ? "outline"
                                            : "destructive"
                                      }
                                      className={`rounded-lg ${
                                        support.status === "HOLD"
                                          ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700"
                                          : support.status === "MATERIAL OK, FALTA SOPORTE"
                                            ? "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700"
                                            : "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700"
                                      }`}
                                    >
                                      {support.status === "HOLD" && <Clock className="w-3 h-3 mr-1" />}
                                      {support.status === "MATERIAL OK, FALTA SOPORTE" && (
                                        <AlertCircle className="w-3 h-3 mr-1" />
                                      )}
                                      {support.status !== "HOLD" && support.status !== "MATERIAL OK, FALTA SOPORTE" && (
                                        <XCircle className="w-3 h-3 mr-1" />
                                      )}
                                      {support.status}
                                    </Badge>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                      <span className={`font-medium ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                        Material:
                                      </span>
                                      <span className={`ml-2 ${darkMode ? "text-gray-400" : "text-slate-500"}`}>
                                        {support.material}
                                      </span>
                                    </div>
                                    <div>
                                      <span className={`font-medium ${darkMode ? "text-gray-300" : "text-slate-600"}`}>
                                        Cantidad:
                                      </span>
                                      <span className={`ml-2 ${darkMode ? "text-gray-400" : "text-slate-500"}`}>
                                        {support.quantity}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
