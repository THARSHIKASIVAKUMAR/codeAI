# 🚀 CodeGenie AI – Full Project Architecture

CodeGenie AI is a production-ready platform that combines a professional React-based IDE with a powerful AI engine and a secure Docker-based code execution sandbox.

## 🏗️ Architecture Overhaul

- **`client/`**: React + Vite frontend for a premium, fast coding experience.
- **`server/`**: Express.js backend for managing prompts, logic, and data.
- **`ai-engine/`**: Specialized models for generation, evaluation, and ranking.
- **`sandbox/`**: Secure, polyglot execution environment using Docker containers.
- **`shared/`**: Common types, constants, and universal utilities.

## 🏁 Getting Started

### Local Setup
1. **Install Dependencies**:
   ```bash
   npm run install-all
   ```
2. **Start Development**:
   ```bash
   npm run dev
   ```

### Docker Setup
1. **Run with Compose**:
   ```bash
   npm run docker:up
   ```

## 🛠️ Features
- **Industry-Level Folder Architecture**: Separation of concerns for high scalability.
- **AI-Driven Logic**: Modular prompt pipelines and model evaluators.
- **Fast Development**: Powered by Vite and workspace management.
- **Secure Sandbox**: Isolated code execution to prevent unauthorized system access.
