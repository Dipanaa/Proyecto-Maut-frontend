---
name: antigravity-ui-blue
description: Guía de estilos, paleta de colores azul vibrante y reglas de diseño en Tailwind CSS para crear componentes de dashboard en Antigravity. Úsala siempre que se creen o modifiquen vistas, tarjetas, botones o gráficos de la interfaz.
---

# Antigravity UI: Guía de Estilos y Paleta de Componentes

Esta guía de estilos es una regla de diseño estricta para el agente de IA de Antigravity. Define los colores, tipografía, espaciados y componentes basados en el diseño de `assets\styles-reference.jfif`.

---

## 1. Paleta de Colores (Tailwind CSS)

### Colores Primarios (Sustitutos del Verde original)
*   **Primary (Azul Vibrante):** `bg-blue-600` / `text-blue-600` (#0F62FE o #0066FF). Sustituye al verde brillante de "Total Balance" y botones principales.
*   **Primary Hover/Dark:** `bg-blue-700` / `text-blue-700` (#0052CC).
*   **Acento (Cian/Azul Claro):** `bg-cyan-500` / `text-cyan-600` (#06B6D4). Usado para variaciones positivas de balance, indicadores secundarios y detalles activos.
*   **Soft Blue (Fondo de Alertas/Badges):** `bg-blue-50` / `text-blue-700` y `bg-cyan-50` / `text-cyan-700`. Sustituye al verde pastel de los pequeños badges de ganancias/ahorros.

### Colores de Soporte e Interfaces (Basados en image_0.png)
*   **Fondo General (Canvas):** `bg-[#F8F9FA]` (Gris ultra claro, limpio y mate).
*   **Fondo de Tarjetas (Cards):** `bg-white` (`#FFFFFF`).
*   **Bordes / Divisiones:** `border-[#F1F3F5]` o `border-slate-100`.
*   **Texto Principal:** `text-[#1A1A1A]` (Gris casi negro para máxima legibilidad).
*   **Texto Secundario:** `text-[#6C7A89]` o `text-gray-500` (Para menús, labels e historial).
*   **Botones Oscuros / Destacados:** `bg-[#0B1528]` (Azul oscuro profundo/casi negro para botones como "Send").

---

## 2. Tipografía y Jerarquía
*   **Fuente:** `font-sans` (Inter o Helvetica Neue/Arial). No usar serifas.
*   **Títulos de Tarjetas:** `text-base font-semibold text-[#1A1A1A]`.
*   **Grandes Métricas:** `text-2xl font-bold tracking-tight text-[#1A1A1A]`.
*   **Subtextos/Descripciones:** `text-xs text-gray-500 font-normal`.

---

## 3. Componentes Clave (Reglas para el Agente IA)

### A. La Tarjeta de "Total Balance" (Héroe)
*   **Estructura:** Card grande, con fondo degradado o sólido en azul vibrante (`bg-gradient-to-br from-blue-600 to-blue-700 text-white p-6 rounded-3xl relative overflow-hidden`).
*   **Badge:** Un pequeño botón circular con el icono "+" en blanco semi-transparente (`bg-white/20`).
*   **Métrica:** Un gran `$20,670` (`text-3xl font-bold tracking-tight`).
*   **Botones Internos:**
    *   **Izquierda:** "Deposit" (`bg-white text-blue-600 rounded-full px-4 py-2 text-xs font-semibold shadow-sm`).
    *   **Derecha:** "Send" con flecha de subida (`bg-[#0A2540] text-white rounded-full px-4 py-2 text-xs font-medium flex items-center gap-1`).

### B. Barra de Navegación Lateral (Sidebar)
*   **Fondo:** `bg-[#F8F9FA]` o `bg-white` con un borde sutil a la derecha.
*   **Item Activo (Dashboard):** Fondo sutilmente sombreado o de color muy claro (`bg-white shadow-sm border border-slate-100`), icono de casa o panel y texto en `text-[#1A1A1A]` con un pequeño acento o simplemente un estado activo en tono azul sutil.
*   **Items Inactivos:** `text-gray-500 hover:text-blue-600 font-medium text-sm flex items-center gap-3 py-2 px-4 transition-colors`.

### C. Tarjetas de Análisis ("Cashflow" y "Statistics")
*   **Contenedor:** `bg-white rounded-3xl border border-slate-100 p-6 shadow-sm`.
*   **Cabecera:** Nombre en la izquierda, selectores y filtros a la derecha (`This Year`, dropdown de tres puntos `···`).
*   **Gráficos de Barras:**
    *   **Ingresos (Income):** Barras en azul oscuro profundo (`bg-[#0B1528]`).
    *   **Egresos (Expense):** Barras en azul vibrante o cian (`bg-blue-400` / `bg-cyan-500`) sustituyendo el verde del original.

### D. Caja de IA / Chat "AI Assistant" (Derecha)
*   **Layout:** Un card con una burbuja avatar animada en degradado azul/cian/morado, una pregunta central de "What Can I help with?" y una caja de entrada en la parte inferior.
*   **Input de Chat:** `border border-slate-100 bg-slate-50/50 rounded-2xl p-4 flex items-center justify-between`.
    *   **Botón de Enviar (↑ Send):** `bg-blue-600 hover:bg-blue-750 text-white rounded-full px-4 py-2 text-xs font-semibold transition-all flex items-center gap-1`.

---

## 4. Clases de Tailwind de Referencia Rápida para el Agente

| Elemento | Clases Tailwind |
| :--- | :--- |
| **Cards Generales** | `bg-white border border-slate-100/80 rounded-[24px] p-6 shadow-sm` |
| **Card Destacado (Azul)** | `bg-blue-600 text-white border-none rounded-[24px] p-6 shadow-md` |
| **Botón Primario (Azul)** | `bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-2 text-xs font-semibold transition-all flex items-center gap-1` |
| **Botón Secundario (Oscuro)**| `bg-[#0B1528] hover:bg-slate-900 text-white rounded-full px-4 py-2 text-xs font-medium` |
| **Badge Positivo / Alerta** | `bg-blue-50 text-blue-600 font-semibold text-xs px-2.5 py-1 rounded-lg` |
| **Texto de Valor / Moneda**| `font-bold text-slate-900 tracking-tight` |
| **Inputs / Chat bar** | `bg-[#F8F9FA] border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-600/20` |