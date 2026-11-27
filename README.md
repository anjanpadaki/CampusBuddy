# CampusBuddy

A MERN app that helps students discover campus events and find teammates, built with DevSecOps practices: CI, container scanning and monitoring.

## Features

- **Students:** browse upcoming events, mark interest, set team status, find teammates
- **Profiles & Explore:** skill profiles, with events and students ranked by skill match
- **Assistant:** a chatbot (Claude) that knows your profile and the upcoming events
- **Admins:** create events and pick winners for past ones

## Tech Stack

| Part | Stack |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express, MongoDB (Mongoose), JWT, bcrypt |
| ML service | Python, FastAPI, scikit-learn (TF-IDF + LSA skill matching) |
| DevOps | Docker, GitHub Actions, Trivy, Prometheus, Grafana |
