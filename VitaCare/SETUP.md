# 🏥 VitaCare — Microservices Healthcare Platform

> **4 Node.js microservices + MongoDB + Premium Frontend — fully Dockerized & Kubernetes-ready**

---

## 📁 Project Structure

```
VitaCare/
├── user-service/            # User auth & management (port 3001)
├── pharmacy-service/        # Medicine inventory      (port 3002)
├── appointment-service/     # Doctor appointments     (port 3003)
├── health-record-service/   # Patient health records  (port 3004)
├── frontend/                # Nginx + HTML/CSS/JS     (port 80)
├── k8s/                     # All Kubernetes manifests
│   ├── namespace.yaml
│   ├── configmap.yaml
│   ├── secrets.yaml
│   ├── mongodb-deployment.yaml
│   ├── user-service.yaml
│   ├── pharmacy-service.yaml
│   ├── appointment-service.yaml
│   ├── health-record-service.yaml
│   └── frontend.yaml
└── SETUP.md                 # ← You are here
```

---

## ⚙️ Prerequisites

| Tool | Version |
|------|---------|
| Docker | 20+ |
| kubectl | 1.25+ |
| AWS CLI (optional) | 2.x |
| A running Kubernetes cluster | 1 master + 2 workers |

Make sure your `kubectl` is configured to point to your cluster:
```bash
kubectl get nodes
# All nodes should be Ready
```

---

## 🚀 Step-by-Step Deployment

### Step 1 — Clone the repo (if needed)

```bash
git clone <your-repo-url>
cd VitaCare
```

---

### Step 2 — Build Docker Images

Replace `<YOUR_DOCKER_USERNAME>` with your **Docker Hub username** (e.g., `johndoe`).

```bash
# User Service
docker build -t <YOUR_DOCKER_USERNAME>/vitacare-user-service:latest ./user-service

# Pharmacy Service
docker build -t <YOUR_DOCKER_USERNAME>/vitacare-pharmacy-service:latest ./pharmacy-service

# Appointment Service
docker build -t <YOUR_DOCKER_USERNAME>/vitacare-appointment-service:latest ./appointment-service

# Health Record Service
docker build -t <YOUR_DOCKER_USERNAME>/vitacare-health-record-service:latest ./health-record-service

# Frontend
docker build -t <YOUR_DOCKER_USERNAME>/vitacare-frontend:latest ./frontend
```

---

### Step 3 — Push Docker Images to Registry

```bash
docker login

docker push <YOUR_DOCKER_USERNAME>/vitacare-user-service:latest
docker push <YOUR_DOCKER_USERNAME>/vitacare-pharmacy-service:latest
docker push <YOUR_DOCKER_USERNAME>/vitacare-appointment-service:latest
docker push <YOUR_DOCKER_USERNAME>/vitacare-health-record-service:latest
docker push <YOUR_DOCKER_USERNAME>/vitacare-frontend:latest
```

---

### Step 4 — Update K8s Manifests with Your Docker Username

Open each file inside `k8s/` and replace `<YOUR_DOCKER_USERNAME>` with your actual Docker Hub username:

```
k8s/user-service.yaml
k8s/pharmacy-service.yaml
k8s/appointment-service.yaml
k8s/health-record-service.yaml
k8s/frontend.yaml
```

You can also do this in one command:
```bash
# Linux/Mac
sed -i 's/<YOUR_DOCKER_USERNAME>/johndoe/g' k8s/*.yaml

# Windows PowerShell
Get-ChildItem k8s/*.yaml | ForEach-Object {
  (Get-Content $_.FullName) -replace '<YOUR_DOCKER_USERNAME>', 'johndoe' | Set-Content $_.FullName
}
```

---

### Step 5 — Deploy to Kubernetes

Apply manifests **in this order**:

```bash
# 1. Create namespace
kubectl apply -f k8s/namespace.yaml

# 2. Create config & secrets
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml

# 3. Deploy MongoDB first (other services need it)
kubectl apply -f k8s/mongodb-deployment.yaml

# 4. Wait for MongoDB to be ready
kubectl -n vitacare wait --for=condition=ready pod -l app=mongodb --timeout=120s

# 5. Deploy all microservices
kubectl apply -f k8s/user-service.yaml
kubectl apply -f k8s/pharmacy-service.yaml
kubectl apply -f k8s/appointment-service.yaml
kubectl apply -f k8s/health-record-service.yaml

# 6. Deploy frontend
kubectl apply -f k8s/frontend.yaml
```

Or deploy everything at once (namespace + config should go first):
```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
sleep 5
kubectl apply -f k8s/
```

---

### Step 6 — Verify Deployment

```bash
# Check all pods
kubectl -n vitacare get pods

# Check all services
kubectl -n vitacare get svc

# Check pod logs (example)
kubectl -n vitacare logs -l app=user-service --tail=20
```

All pods should show `Running` with `1/1` ready.

---

### Step 7 — Access the Application

The frontend is exposed via **NodePort 30080** on any worker node:

```
http://<WORKER_NODE_IP>:30080
```

To find your worker node IPs:
```bash
kubectl get nodes -o wide
```

---

## 🔒 Changing Secrets (Important!)

The default credentials in `k8s/secrets.yaml` are:
- MongoDB user: `admin`
- MongoDB pass: `password`
- JWT secret: `vitacare-jwt-secret-key-2024`

**For production, update the base64 values:**
```bash
echo -n "your-new-password" | base64
# Use the output in k8s/secrets.yaml
```

---

## 🧑‍🤝‍🧑 Sharing with Teammates

Your teammate only needs to:

1. **Pull the Docker images** (they're public on Docker Hub) — or build from source
2. **Update** `<YOUR_DOCKER_USERNAME>` in the YAML files to match your Docker Hub username
3. **Run** `kubectl apply -f k8s/` on their cluster
4. **Access** `http://<their-worker-node-ip>:30080`

That's it — fully portable!

---

## 🛑 Tear Down

```bash
kubectl delete namespace vitacare
```

This deletes **everything** — pods, services, configmaps, secrets — in one command.

---

## 📡 API Endpoints (for reference)

| Service | Endpoint | Methods |
|---------|----------|---------|
| **User** | `/api/users` | GET |
| | `/api/users/register` | POST |
| | `/api/users/login` | POST |
| | `/api/users/:id` | GET, DELETE |
| **Pharmacy** | `/api/pharmacy` | GET, POST |
| | `/api/pharmacy/:id` | GET, PUT, DELETE |
| **Appointment** | `/api/appointments` | GET, POST |
| | `/api/appointments/:id` | GET, PUT, DELETE |
| **Health Record** | `/api/records` | GET, POST |
| | `/api/records/:id` | GET, PUT, DELETE |
| | `/api/records/patient/:email` | GET |

All services also have a `/health` endpoint (e.g., `/api/users/health`).
