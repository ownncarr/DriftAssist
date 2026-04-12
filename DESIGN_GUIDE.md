# Reactor-web Design Language Guide

This document defines the core aesthetic principles for building UIs that match the **Reactor-web** and **DriftAssist** premium dark-mode ecosystem. Use this guide to ensure visual consistency and high-fidelity output for all future components.

---

## 🖤 1. Foundation: The Deep Dark Core
The first rule of Reactor-web is depth. We avoid standard "dark grays" in favor of absolute depth.

- **Background**: Always use `#030303` (Absolute Black). This provides the canvas for our lighting effects.
- **Surface Material**: Use the **Glassmorphism** pattern for all containers.
  - **Class**: `.glass-card`
  - **Logic**: `bg-[#111]/40` + `backdrop-blur-xl` + `border border-white/10`.
  - **Effect**: This creates a "frosted" look that feels premium and tactile.

---

## 🎨 2. The Color & Light Palette
We use vibrant, high-contrast accents sparingly against the dark background.

- **Primary Accent**: Electric Blue / Indigo (`bg-blue-600` / `text-blue-400`).
- **Semantic Colors**:
  - **Success**: Emerald 400 (`text-emerald-400`).
  - **Warning**: Amber 400 (`text-amber-400`).
  - **Error/Destructive**: Red 400 (`text-red-400`).
- **Lighting (Ambient Blobs)**: Use absolute-positioned, blurred divs to create an "alive" feel.
  - **Token**: `bg-indigo-600/10` with `blur-[120px]` and `opacity-20`.
  - **Animation**: Apply the `drift` keyframe animation for subtle movement.

---

## 🔡 3. Typography Hierarchy
Reactor-web uses a three-font system to delineate information types.

| Role | Font Family | Usage |
| :--- | :--- | :--- |
| **Headers** | `Plus Jakarta Sans` | Titles, Modal Headers, Section Labels. |
| **Diagnostics** | `Outfit` | Numbers, Large Values, UI Stats. |
| **Body / Meta** | `Inter` | Descriptions, Metadata, Tables, Code. |

### **Text Tokens**
- **Metadata Labels (The "Pro" Look)**: 
  - `text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500`
  - *Golden Rule*: Labels should be tiny, thin, and spaced out.
- **Primary Values**:
  - `text-3xl font-black text-white font-outfit tracking-tight`
  - *Golden Rule*: Numbers should feel heavy and modern.

---

## ✨ 4. Interaction & Motion
Motion should feel organic and high-end, never jarring.

- **Hover States**:
  - Borders should transition from `white/10` to `blue-500/30`.
  - Backgrounds should gain a subtle "Inner Glow" using `bg-white/[0.04]`.
- **Status Indicators**:
  - Use `animate-pulse` for "Ready" or "Scanning" states.
  - Use `animate-spin` (slowed down) for processing or loading.
  - **Shimmer Effect**: Add a `.shimmer` class to cards that are loading or highlight-priority.

---

## 🛠️ 5. Component Construction Rules

### **The Header Pattern**
Each section or modal should start with a structured header:
1. **Icon Container**: A 40x40px box with `bg-accent/10`, `border-accent/20`, and `rounded-xl`.
2. **Title Block**: Bold `SheetTitle` + Metadata `SheetDescription` below it.
3. **Separator**: A subtle `border-b border-white/5` line.

### **The Metric HUD Pattern**
When displaying data cards:
- Use `grid-cols-2` or `grid-cols-4`.
- Feature a icon in the top right corner.
- Include a "Trend" badge in the bottom right: `text-[9px] font-bold bg-white/5 px-2 py-1 rounded-md`.

---

## 🚀 6. Repeatable Implementation Checklist
1. [ ] Wrap the layout in a `#030303` container.
2. [ ] Inject at least 2 **Ambient Blobs** (`blob-ambient`) behind the content.
3. [ ] Every card must be a `.glass-card`.
4. [ ] Ensure all labels use `tracking-[0.15em]` and `uppercase`.
5. [ ] Check that numbers use the `Outfit` font.
6. [ ] Apply `backdrop-blur-xl` to all overlays (Headers, Sheets, Popovers).

---
*Reference: DriftAssist Platform Design Manual v1.0*
