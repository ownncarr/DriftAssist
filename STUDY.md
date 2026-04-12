# DriftAssist Architecture & Study Guide

This guide breaks down the core technologies, patterns, and engineering concepts implemented in **DriftAssist**. Use this as a map to rebuild this system from scratch or to master the "Reactor-web" style of development.

---

## 🏗️ 1. Technical Stack

### **Frontend: Premium React (CRA + Craco)**
- **Meta-Framework**: Create React App (CRA) 5.x — chosen for enterprise stability and mature ecosystem.
- **Compiler Control**: `@craco/craco` — used to customize the Webpack configuration (e.g., path aliases like `@/`) without ejecting.
- **Styling Engine**: **Tailwind CSS v3** — specifically chosen for its mature utility system and compatibility with complex glassmorphism effects.
- **Component Primitives**: **Radix UI** — provides unstyled, accessible components (Sheet, Dialog, Tabs) serving as the foundation for the "Deep Logic" UI.
- **Visualization**: **Recharts** — high-performance SVG charting, customized with dark-mode gradients and custom tooltips.

### **Backend: High-Performance FastAPI**
- **Web Framework**: **FastAPI (Python)** — asynchronous API framework leveraging Pydantic for strict data validation (Models/Schemas).
- **Server Gateway**: **Uvicorn** — an ASGI server implementation for lightning-fast request handling.
- **Database Orchestration**: **Supabase** — uses the PostgREST extension to provide real-time updates and seamless PostgreSQL integration.
- **AI Engine**: **LangChain + Google Gemini** — orchestration for the event explanation engine, using few-shot prompting to analyze telemetry data.

---

## 🎨 2. Design System: "Deep Logic" Aesthetic
To build the DriftAssist UI from scratch, you must master these **modern web design** tokens:

- **Glassmorphism**: Using `backdrop-blur-xl`, `bg-white/[0.02]`, and `border-white/10` to create a layered, premium depth.
- **Ambient Lighting**: Implementing "Blobs" (absolute positioned blurred divs) with `blur-[120px]` and low opacity to create an alive, drifting background.
- **Typography Integration**: Leveraging **Plus Jakarta Sans** for headings (modern/clean) and **Outfit** for specialized diagnostics.
- **Micro-interactions**: Use of `shimmer` animations and `animate-pulse` states to provide immediate status feedback (e.g., "Simulation Running").

---

## ⚙️ 3. Core Engineering Concepts

### **A. Telemetry Ingestion & Real-time Simulation**
- **Architecture Neutrality**: DriftAssist monitors the 'vital signs' of any machine learning model (Supervised or Unsupervised). Whether it is a **CNN** processing pixel distributions, an **RNN** tracking sequence variance, or an **Isolation Forest** monitoring anomaly scores, the ingestion pipeline treats all inputs as agnostic features.
- **Simulation Logic**: Building a high-fidelity pipeline that mimics real-world telemetry patterns across any AI vertical.
- **Process Spawning**: Using Python’s `subprocess.Popen` within a web worker/route to trigger external scripts from the UI.

### **B. Statistical Monitoring**
- **Feature Statistics**: Capturing `Mean` and `Standard Deviation` for every feature and monitoring for anomalies.
- **Drift Detection**: Analyzing the variance between baseline metrics and current operational windows to trigger visual alerts.

### **C. Full-Stack Environment Management**
- **Proxy Configuration**: Mapping frontend requests (Port 3000) to a backend (Port 8000) via the `proxy` field in `package.json`.
- **Virtual Environments**: Using isolated `.venv` environments to manage binary conflicts between system Python and app dependencies (e.g., `requests`, `python-multipart`).
- **Concurrent Execution**: Orchestrating frontend, backend, and debug tools simultaneously using the `concurrently` package.

---

## 🎓 4. Knowledge Checklist for Rebuilding
If you were to build this from scratch today, you would need:
- [ ] **React Hooks Mastery**: `useCallback`, `useEffect`, and state management for real-time dashboards.
- [ ] **Tailwind Configuration**: Deep understanding of `tailwind.config.js` extensions (animations, keyframes, colors).
- [ ] **FastAPI Routing**: Creating modular routers and managing dependency injection (API Keys/Settings).
- [ ] **PostgreSQL Layout**: Designing tables with foreign keys (Models -> Metrics -> Events) for efficient traversal.
- [ ] **Prompt Engineering**: Designing system messages for LLMs that output consistent JSON structures for the UI.

---
*Created as part of the DriftAssist Technical Portfolio.*
