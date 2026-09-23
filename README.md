# CollabDocs

> Real-time collaborative document editor built with React, TypeScript, Node.js, Express, MongoDB, Redis, Socket.io, and JWT.

CollabDocs is a full-stack collaborative document editing application where multiple users can work on the same document in real time.

The project demonstrates:

- React + TypeScript frontend
- Node.js + Express + TypeScript backend
- MongoDB persistence
- JWT authentication
- Access/refresh token authentication
- Role-based document permissions
- Real-time collaboration using Socket.io
- Redis Pub/Sub for multi-server WebSocket synchronization
- `.docx` file upload and text extraction
- REST API architecture
- Protected routes
- Scalable WebSocket architecture
- Tailwind CSS
- Shadcn UI

---

# Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Project Structure](#3-project-structure)
4. [Technology Stack](#4-technology-stack)
5. [Prerequisites](#5-prerequisites)
6. [Clone the Repository](#6-clone-the-repository)
7. [Client Setup](#7-client-setup)
8. [Tailwind CSS Setup](#8-tailwind-css-setup)
9. [Shadcn UI Setup](#9-shadcn-ui-setup)
10. [Server Setup](#10-server-setup)
11. [Environment Variables](#11-environment-variables)
12. [MongoDB Setup](#12-mongodb-setup)
13. [Redis Setup](#13-redis-setup)
14. [Authentication Architecture](#14-authentication-architecture)
15. [WebSocket Architecture](#15-websocket-architecture)
16. [Redis Pub/Sub Architecture](#16-redis-pubsub-architecture)
17. [Complete WebSocket Flow](#17-complete-websocket-flow)
18. [Document Collaboration Flow](#18-document-collaboration-flow)
19. [File Upload Flow](#19-file-upload-flow)
20. [API Structure](#20-api-structure)
21. [Client Folder Structure](#21-client-folder-structure)
22. [Server Folder Structure](#22-server-folder-structure)
23. [Running the Application](#23-running-the-application)
24. [Testing With Postman](#24-testing-with-postman)
25. [Production Build](#25-production-build)
26. [Deployment](#26-deployment)
27. [Git Workflow](#27-git-workflow)
28. [Future Improvements](#28-future-improvements)

---

# 1. Project Overview

CollabDocs is a real-time collaborative document editing platform.

Users can:

- Register an account
- Login securely
- Create documents
- Edit documents
- Share documents with other users
- Collaborate with multiple users
- See real-time document changes
- Upload `.docx` files
- Extract text from uploaded documents
- Manage document permissions
- Receive real-time updates through WebSockets

The application uses REST APIs for normal CRUD operations and Socket.io for real-time collaboration.

Redis is used as a Pub/Sub layer so WebSocket events can be synchronized when the backend is running across multiple server instances.

---

# 2. Architecture

The application follows a client-server architecture.

```text
                         ┌─────────────────────┐
                         │      Browser 1      │
                         │ React + TypeScript  │
                         └──────────┬──────────┘
                                    │
                             HTTP / WebSocket
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │   Load Balancer     │
                         └──────────┬──────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
                    ▼                               ▼
          ┌──────────────────┐             ┌──────────────────┐
          │ Node Server #1   │             │ Node Server #2   │
          │ Express/Socket.io│             │ Express/Socket.io│
          └────────┬─────────┘             └────────┬─────────┘
                   │                                │
                   └──────────────┬─────────────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │      Redis      │
                         │    Pub / Sub    │
                         └─────────────────┘
                                  │
                                  ▼
                         ┌─────────────────┐
                         │     MongoDB     │
                         │   Persistence   │
                         └─────────────────┘




CollabDocs/
│
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── server/
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
│
├── Documentation.md
├── README.md
├── .gitignore
└── package.json
