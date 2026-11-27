# 🚀 CampusBuddy 🎓

A full-stack **MERN (MongoDB, Express, React, Node.js)** application that helps students discover campus events and find teammates — built with **DevSecOps practices, CI/CD pipelines, and containerization**.

---

## 🌟 Overview

CampusBuddy is designed to simplify campus collaboration by:

* 📅 Showcasing upcoming events
* 🤝 Helping students find teammates
* 🔐 Ensuring secure access with role-based authentication
* ⚙️ Demonstrating real-world DevSecOps workflows

---

## ✨ Features

### 👤 Student

* View all upcoming events
* Mark interest in events
* Find teammates for specific events
* Update team status (Has team / Looking for team)
* **Profile**: skills with proficiency levels, skills wanted in teammates, bio, department, year, GitHub/LinkedIn
* **Explore**: upcoming events ranked by fit with your skills, plus AI-matched students with *similar* or *complementary* skills (optionally only those interested in a given event)
* **CampusBuddy Assistant**: a help chatbot (Claude) that knows your profile and the upcoming events

### 🤖 AI / ML Skill Matching (`ml-service/`)

A Python (FastAPI + scikit-learn) microservice that the backend calls internally:

1. Skills are normalised (`ReactJS` → `react`) and mapped to categories (Frontend, AI/ML, Security, …).
2. Each student becomes a bag of skill and category tokens weighted by proficiency, vectorised with **TF-IDF**.
3. **Truncated SVD (LSA)** learns latent skill themes from co-occurrence across students.
4. **Similar** = blended cosine similarity (TF-IDF + LSA). **Complementary** = the candidate's strength in categories where you're weak, how well they cover the skills you're looking for, and a little shared ground.
5. Events are ranked by content-based cosine similarity between your skills and the skills/categories in the event title and type.

If the ML service is unreachable, the backend falls back to simple skill-overlap matching, so Explore keeps working.

### ⚙️ Running the new features

* `docker compose up --build` starts the `ml-service` container automatically (internal only, no host port).
* The chatbot needs an Anthropic API key: copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without it, the chat replies "not configured" and everything else works.
* `node backend/seedProfiles.js` seeds demo students with skill profiles (password `student123`).
* For local dev without Docker: `cd ml-service && pip install -r requirements.txt && uvicorn app.main:app --port 8000`.

### 👨‍🏫 Admin

* Create and manage events
* Restricted access to event creation
* Role-based authorization

---

## 🏗️ Tech Stack

### 💻 Frontend

* React.js
* Axios
* Tailwind CSS (or your styling framework)

### 🖥️ Backend

* Node.js
* Express.js
* MongoDB (Mongoose)

### 🔐 Security

* JWT Authentication
* Password hashing with bcrypt
* Role-Based Access Control (RBAC)

---



## 🔁 CI/CD Pipeline

### ⚙️ Continuous Integration

Implemented using GitHub Actions

On every push / pull request:

* Install dependencies (frontend + backend)
* Build frontend application
* Validate backend execution
* Build Docker images
* Run security scans using Trivy

### 🔐 Security Checks

* Scans Docker images for:

  * CRITICAL vulnerabilities
  * HIGH severity issues

---

## 🚀 Continuous Deployment

### 🌐 Frontend Deployment

* Hosted on Vercel
* Automatic deployment on every GitHub push

### 🖥️ Backend Deployment

* Hosted on Render (or similar)
* Environment variables configured securely

---

## 🔄 CI/CD Workflow

1. Developer pushes code to GitHub
2. GitHub Actions runs CI pipeline
3. Docker images are built and scanned
4. Frontend auto-deploys on Vercel
5. Backend auto-deploys on Render

---



## 🔐 DevSecOps Practices

* Environment variables using `.env`
* Secure JWT authentication
* Password hashing (bcrypt)
* Rate limiting (optional)
* Helmet for HTTP security headers
* Vulnerability scanning using Trivy
* Containerized deployment with Docker

---

## ⭐ Conclusion

CampusBuddy demonstrates:

* Full-stack MERN development
* Secure authentication & authorization
* CI/CD pipeline integration
* Docker-based containerization
* Real-world DevSecOps practices

---


